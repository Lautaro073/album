import {
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
  type Material,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** Center and height of a piece of the page, in client pixels. */
export type AlbumFrame = { x: number; y: number; height: number };

type AlbumSceneOptions = {
  canvas: HTMLCanvasElement;
  recovering: boolean;
  model: ArrayBuffer;
  photoUrl: string | null;
  names: readonly string[];
  months: number;
  /** Where the closed album goes. */
  getCoverFrame: () => AlbumFrame | null;
  /** Where the visible pages go: one page on phones, a spread on wide screens. */
  getPagesFrame: () => (AlbumFrame & { spread: boolean }) | null;
  onPagesReady: () => void;
  onClosed: () => void;
};

export type AlbumScene = {
  show: (opened: boolean) => void;
  open: () => void;
  close: () => void;
  look: (x: number, y: number) => void;
  drag: (deltaX: number, deltaY: number) => void;
  release: () => void;
  /** Whether there was a snitch under the finger. */
  catchSnitch: (clientX: number, clientY: number) => boolean;
  refresh: () => void;
  dispose: () => void;
};

// Model units (1 = 10 cm) defined in blender/album.py.
const COVER = { height: 3.2, z: 0.23 };
const PAGES = { height: 3.04, z: 0.125, gutterX: -1.055, pageCenterX: 0.036 };

const FIELD_OF_VIEW = 26;
const OPEN_SECONDS = 2.4;
const CLOSE_SECONDS = 1.7;
const PAGES_READY_AT = 0.9;
const REST_YAW = -0.4;
const REST_PITCH = 0.15;
const TURN = Math.PI * 2;
const SNITCH_REACH_PX = 44;
const SLOW_FRAME_SECONDS = 0.04;
// Fast screens draw every other frame, which looks the same and saves battery.
const MIN_FRAME_MS = 9.5;

export async function createAlbumScene(options: AlbumSceneOptions): Promise<AlbumScene> {
  const { canvas } = options;
  const rootStyle = getComputedStyle(document.documentElement);
  const handFont = rootStyle.getPropertyValue("--font-hand") || "cursive";
  const monoFont = rootStyle.getPropertyValue("--font-geist-mono") || "monospace";
  const [gltf, photo] = await Promise.all([
    new GLTFLoader().parseAsync(options.model, ""),
    options.photoUrl ? new TextureLoader().loadAsync(options.photoUrl).catch(() => null) : null,
    document.fonts.load(`700 100px ${handFont}`).catch(() => null),
    document.fonts.load(`600 40px ${monoFont}`).catch(() => null),
  ]);

  const mobile = window.matchMedia("(pointer: coarse)").matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !options.recovering });
  let pixelRatio = Math.min(window.devicePixelRatio, options.recovering ? 1 : mobile ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = NeutralToneMapping;
  // Checking the shaders blocks the page while the phone compiles them.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.shadowMap.enabled = true;
  // Keep the same book and flight animation even without floating-point render targets.
  const lightweight = options.recovering || !renderer.extensions.has("EXT_color_buffer_float");
  renderer.shadowMap.type = lightweight ? PCFShadowMap : VSMShadowMap;

  const scene = new Scene();
  let environment: ReturnType<PMREMGenerator["fromScene"]> | undefined;
  if (lightweight) {
    scene.add(new HemisphereLight("#fff6ea", "#e2c3be", 1.6));
  } else {
    const generator = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    environment = generator.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.7;
    generator.dispose();
    room.dispose();
  }

  const keyLight = new DirectionalLight("#fff0d9", 2.2);
  keyLight.position.set(-2, 3.2, 7.4);
  keyLight.castShadow = true;
  // Small and blurred: soft shadows that a phone can redraw on every frame.
  keyLight.shadow.mapSize.set(512, 512);
  keyLight.shadow.radius = 5;
  keyLight.shadow.blurSamples = 10;
  keyLight.shadow.bias = -0.0008;
  keyLight.shadow.normalBias = 0.03;
  Object.assign(keyLight.shadow.camera, { left: -4.6, right: 3.2, top: 3, bottom: -3, near: 1, far: 14 });

  const rimLight = new DirectionalLight("#ffd3dd", 1);
  rimLight.position.set(4, 1.5, 2.4);

  const table = new Mesh(new PlaneGeometry(18, 18), new ShadowMaterial({ color: "#2a1218", opacity: 0.3 }));
  table.receiveShadow = true;

  const album = new Group();
  album.add(gltf.scene);
  scene.add(keyLight, rimLight, table, album);

  gltf.scene.traverse((node) => {
    if (node instanceof Mesh) {
      node.castShadow = true;
      node.receiveShadow = true;
      // The leaves bend with morph targets, outside of their resting bounds.
      node.frustumCulled = false;
    }
  });

  if (photo) {
    photo.colorSpace = SRGBColorSpace;
    sharpen(photo);
  }

  dress("CoverPhoto", new MeshStandardMaterial({ color: photo ? "#ffffff" : "#f1e2d8", map: photo, roughness: 0.62 }));
  dress("CoverFoil", goldFoil(paintCover(options.names, options.months, handFont, monoFont)));
  dress("HeartLabel", goldFoil(paintHeart(options.months, handFont)));

  const clip = gltf.animations[0]!;
  const mixer = new AnimationMixer(gltf.scene);
  mixer.clipAction(clip).play();

  const clasp = [part("HeartClasp"), part("HeartLabel")];
  const ribbon = part("Ribbon");
  const snitch = part("Snitch");
  const wings = [part("SnitchWingL"), part("SnitchWingR")];
  const sparks = createSparks();
  // Both move around the album, not with it.
  scene.add(snitch, sparks.points);
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  const size = new Vector2();
  const spot = new Vector3();

  let progress = 0;
  let direction: -1 | 0 | 1 = 0;
  let speed = 1;
  let running = false;
  let dragging = false;
  let previousTime = 0;
  let elapsed = 0;
  let awakeUntil = 0;
  let slowFrames = 0;
  let flight = 0;
  let fright = 0;
  let yaw = 0;
  let yawTarget = 0;
  let yawVelocity = 0;
  let pitch = 0;
  let pitchTarget = 0;
  let gazeX = 0;
  let gazeY = 0;
  let gazeTargetX = 0;
  let gazeTargetY = 0;
  let coverFrame: AlbumFrame = { x: 0, y: 0, height: 1 };
  let pagesFrame: (AlbumFrame & { spread: boolean }) | null = null;

  function part(name: string) {
    const node = gltf.scene.getObjectByName(name);

    if (!node) {
      throw new Error(`Falta la pieza ${name} en el modelo del album.`);
    }

    return node;
  }

  function dress(name: string, material: Material) {
    const mesh = part(name) as Mesh<PlaneGeometry, Material>;
    mesh.material.dispose();
    mesh.material = material;
    mesh.castShadow = false;
  }

  function sharpen(texture: Texture) {
    // glTF puts the UV origin at the top left corner.
    texture.flipY = false;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }

  function goldFoil(texture: Texture) {
    texture.colorSpace = SRGBColorSpace;
    sharpen(texture);

    return new MeshStandardMaterial({
      map: texture,
      metalness: 0.45,
      roughness: 0.3,
      transparent: true,
      depthWrite: false,
    });
  }

  function pose() {
    // The clip would wrap to the start at its exact duration.
    mixer.setTime(Math.min(progress * clip.duration, clip.duration - 0.001));
  }

  function placeCamera() {
    const { left, top } = canvas.getBoundingClientRect();
    const { clientWidth, clientHeight } = canvas;
    renderer.getSize(size);

    if (size.x !== clientWidth || size.y !== clientHeight) {
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
    }

    coverFrame = options.getCoverFrame() ?? coverFrame;
    pagesFrame = options.getPagesFrame() ?? pagesFrame;

    const pages = pagesFrame ?? { ...coverFrame, spread: false };
    const pagesX = pagesFrame?.spread ? PAGES.gutterX : PAGES.pageCenterX;
    const view = MathUtils.smootherstep(progress, 0.1, 0.95);
    const mix = (from: number, to: number) => MathUtils.lerp(from, to, view);
    // Interpolating the logarithm keeps the zoom speed constant.
    const unitsPerPixel = Math.exp(mix(Math.log(COVER.height / coverFrame.height), Math.log(PAGES.height / pages.height)));
    const centerX = mix(coverFrame.x, pages.x) - left;
    const centerY = mix(coverFrame.y, pages.y) - top;
    // Stepping back halfway leaves room for the cover, which swings towards the camera.
    const stepBack = 1 + 0.26 * Math.sin(Math.PI * view);
    const distance = (stepBack * clientHeight * unitsPerPixel) / (2 * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)));

    camera.position.set(
      mix(0, pagesX) - (centerX - clientWidth / 2) * unitsPerPixel,
      (centerY - clientHeight / 2) * unitsPerPixel,
      distance + mix(COVER.z, PAGES.z),
    );
    camera.near = Math.max(0.1, distance - 6);
    camera.far = distance + 8;
    camera.updateProjectionMatrix();
  }

  /** It circles the album, in front and behind, and leaves when the album opens. */
  function flySnitch(delta: number) {
    const away = MathUtils.smoothstep(progress, 0, 0.3);
    snitch.visible = away < 1;

    if (!snitch.visible) {
      return;
    }

    fright = MathUtils.damp(fright, 0, 1.5, delta);
    flight += delta * (1 + fright);
    // Leave room for both wings on narrow screens, even when flying toward the camera.
    const depth = 0.34 + 0.92 * Math.cos(flight * 0.52 + 0.9);
    const halfWidth = (camera.position.z - depth) * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)) * camera.aspect;
    const radius = MathUtils.clamp(halfWidth - 0.54, 0.55, 1.34);
    snitch.position.set(
      radius * Math.sin(flight * 0.52 + 0.9) + 0.05 * Math.sin(flight * 7.3),
      0.62 + 1.08 * Math.sin(flight * 0.36 + 1.3) + 0.06 * Math.sin(flight * 5.1) + away * 4,
      depth,
    );
    snitch.rotation.set(0.12, Math.sin(flight * 0.52) * 0.5, -0.22 * Math.cos(flight * 0.52 + 0.9));

    const flap = 0.18 + 0.62 * Math.sin(elapsed * 41);
    wings[0]!.rotation.z = -flap;
    wings[1]!.rotation.z = flap;
  }

  /** A phone that cannot keep up draws fewer pixels. */
  function easeLoad(delta: number) {
    slowFrames = delta > SLOW_FRAME_SECONDS ? slowFrames + 1 : Math.max(0, slowFrames - 1);

    if (slowFrames > 20 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.5);
      renderer.setPixelRatio(pixelRatio);
      slowFrames = 0;
    }
  }

  function frame(now: number) {
    if (now - previousTime < MIN_FRAME_MS) {
      return;
    }

    const delta = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    easeLoad(delta);

    if (direction !== 0) {
      const wasReady = progress >= PAGES_READY_AT;
      const seconds = direction === 1 ? OPEN_SECONDS : CLOSE_SECONDS;
      progress = MathUtils.clamp(progress + (direction * speed * delta) / seconds, 0, 1);
      pose();

      if (direction === 1 && !wasReady && progress >= PAGES_READY_AT) {
        options.onPagesReady();
      }

      if (progress === 0) {
        options.onClosed();
      }

      if (progress === 0 || progress === 1) {
        direction = 0;
      }
    }

    const previousYaw = yaw;
    const closed = 1 - MathUtils.smoothstep(progress, 0, 0.5);
    yaw = MathUtils.damp(yaw, yawTarget, dragging ? 22 : 5, delta);
    pitch = MathUtils.damp(pitch, pitchTarget, dragging ? 22 : 5, delta);
    gazeX = MathUtils.damp(gazeX, gazeTargetX, 4, delta);
    gazeY = MathUtils.damp(gazeY, gazeTargetY, 4, delta);
    yawVelocity = delta > 0 ? (yaw - previousYaw) / delta : 0;
    elapsed += delta;

    const breath = Math.sin(elapsed * 0.9);
    album.rotation.set(
      pitch + (REST_PITCH + gazeY * 0.14 + breath * 0.012) * closed,
      yaw + (REST_YAW + gazeX * 0.26 + Math.sin(elapsed * 0.6) * 0.045) * closed,
      0,
    );
    album.position.y = breath * 0.025 * closed;
    // Closed it floats, so it can turn freely; as it opens it lands on the table.
    table.position.z = MathUtils.lerp(-0.26, -0.62 - Math.abs(Math.sin(album.rotation.y)) * 0.95, closed);
    ribbon.rotation.z = Math.sin(elapsed * 1.3) * 0.05 * closed - MathUtils.clamp(yawVelocity * 0.05, -0.3, 0.3);

    const beat = progress === 0 ? heartbeat(elapsed) : 1;
    clasp.forEach((piece) => piece.scale.setScalar(beat));

    placeCamera();
    flySnitch(delta);
    sparks.update(delta);
    renderer.render(scene, camera);

    const turning = dragging || Math.abs(yawTarget - yaw) > 0.001 || Math.abs(pitchTarget - pitch) > 0.001;

    if (direction === 0 && !turning && now > awakeUntil && progress === 1) {
      renderer.setAnimationLoop(null);
      running = false;
    }
  }

  function wake() {
    if (!running) {
      running = true;
      previousTime = performance.now();
      renderer.setAnimationLoop(frame);
    }
  }

  function release() {
    dragging = false;
    // A quick flick completes the turn; otherwise it comes back to the front.
    yawTarget = Math.round((yawTarget + yawVelocity * 0.3) / TURN) * TURN;
    pitchTarget = 0;
    wake();
  }

  pose();
  await renderer.compileAsync(scene, camera);

  return {
    show(opened) {
      progress = opened ? 1 : 0;
      pose();
      frame(performance.now());
      wake();
    },
    open() {
      // A second tap speeds up the opening.
      speed = direction === 1 ? 4 : 1;

      if (direction !== 1) {
        sparks.burst(clasp[0]!.getWorldPosition(spot));
      }

      direction = 1;
      release();
    },
    close() {
      speed = 1;
      direction = -1;
      wake();
    },
    look(x, y) {
      gazeTargetX = x;
      gazeTargetY = y;
    },
    drag(deltaX, deltaY) {
      dragging = true;
      yawTarget += deltaX * 0.0085;
      pitchTarget = MathUtils.clamp(pitchTarget + deltaY * 0.004, -0.6, 0.6);
      wake();
    },
    release,
    catchSnitch(clientX, clientY) {
      const { left, top } = canvas.getBoundingClientRect();
      const { x, y, z } = snitch.position;
      const hidden = z < 0.2 && Math.abs(x) < 1.1 && Math.abs(y) < 1.6;
      spot.copy(snitch.position).project(camera);
      const distance = Math.hypot(
        clientX - left - ((spot.x + 1) / 2) * canvas.clientWidth,
        clientY - top - ((1 - spot.y) / 2) * canvas.clientHeight,
      );

      if (progress > 0 || hidden || distance > SNITCH_REACH_PX) {
        return false;
      }

      sparks.burst(snitch.position);
      fright = 9;
      return true;
    },
    refresh() {
      // page-flip moves its pages in its own frames, so follow them for a moment.
      awakeUntil = performance.now() + 400;
      wake();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      scene.traverse((node) => {
        if (node instanceof Mesh || node instanceof Points) {
          node.geometry.dispose();
          [node.material as Material | Material[]].flat().forEach((material) => material.dispose());
        }
      });
      environment?.dispose();
      renderer.dispose();
    },
  };
}

/** A burst of golden stars. */
function createSparks() {
  const count = 24;
  const positions = new BufferAttribute(new Float32Array(count * 3), 3);
  const geometry = new BufferGeometry().setAttribute("position", positions);
  const star = paint(64, 64, (context) => {
    context.fillStyle = "#ffd774";
    drawShape(context, 32, 32, 30, STAR);
  });
  star.colorSpace = SRGBColorSpace;
  const material = new PointsMaterial({ map: star, size: 0.36, transparent: true, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  let age = 0;

  return {
    points,
    burst(origin: Vector3) {
      points.position.copy(origin);
      points.visible = true;
      age = 0;
    },
    update(delta: number) {
      if (!points.visible) {
        return;
      }

      age = Math.min(1, age + delta / 1.2);
      const spread = 1 - (1 - age) ** 3;

      for (let index = 0; index < count; index += 1) {
        const angle = index * 2.4;
        const reach = spread * (0.35 + 0.8 * Math.abs(Math.sin(index * 127.1)));
        positions.setXYZ(index, Math.cos(angle) * reach, Math.sin(angle) * reach - 0.4 * age * age, 0.2 + 0.4 * reach);
      }

      positions.needsUpdate = true;
      material.opacity = 1 - age ** 2;
      points.visible = age < 1;
    },
  };
}

/** Two quick beats and a pause, to invite a tap on the clasp. */
function heartbeat(seconds: number): number {
  const moment = seconds % 2.6;
  const beat = (at: number, strength: number) => strength * Math.exp(-(((moment - at) / 0.07) ** 2));

  return 1 + beat(0.3, 0.09) + beat(0.58, 0.055);
}

function paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.lineCap = "round";
  context.textAlign = "center";
  context.textBaseline = "middle";
  draw(context);

  return new CanvasTexture(canvas);
}

function goldText(context: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  const gold = context.createLinearGradient(0, y - size * 0.42, 0, y + size * 0.42);
  gold.addColorStop(0, "#fff4cf");
  gold.addColorStop(0.42, "#f0c46a");
  gold.addColorStop(0.62, "#c88b32");
  gold.addColorStop(1, "#f7dc97");
  context.fillStyle = gold;
  context.fillText(text, x, y);
}

const STAR = [[0, -1], [0.22, -0.22], [1, 0], [0.22, 0.22], [0, 1], [-0.22, 0.22], [-1, 0], [-0.22, -0.22]];

function drawShape(context: CanvasRenderingContext2D, x: number, y: number, size: number, points: number[][]) {
  context.beginPath();
  points.forEach(([pointX, pointY]) => context.lineTo(x + pointX! * size, y + pointY! * size));
  context.fill();
}

/** Lettering stamped on the leather. */
function paintCover(names: readonly string[], months: number, handFont: string, monoFont: string): CanvasTexture {
  return paint(1152, 1792, (context) => {
    const center = 576;

    context.font = `600 40px ${monoFont}`;
    context.letterSpacing = "16px";
    goldText(context, "NUESTRO ÁLBUM", center + 8, 112, 40);
    context.letterSpacing = "0px";

    const title = names.join(" & ");
    context.font = `700 200px ${handFont}`;
    const titleSize = Math.min(200, (200 * 1030) / context.measureText(title).width);
    context.font = `700 ${titleSize}px ${handFont}`;
    goldText(context, title, center, 270, titleSize);

    // A flourish on each side of a lightning bolt.
    context.strokeStyle = "#e3b259";
    context.fillStyle = "#f0c46a";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(center - 226, 404);
    context.bezierCurveTo(center - 160, 368, center - 112, 432, center - 46, 398);
    context.moveTo(center + 46, 398);
    context.bezierCurveTo(center + 112, 364, center + 160, 428, center + 226, 392);
    context.stroke();
    drawShape(context, center, 398, 46, [[0.2, -1], [-0.55, 0.16], [-0.06, 0.16], [-0.24, 1], [0.55, -0.24], [0.06, -0.24]]);

    for (const [x, y, radius] of [[150, 150, 17], [214, 408, 11], [1010, 128, 13], [958, 420, 18], [1046, 1010, 12], [292, 1690, 14], [946, 1630, 11]]) {
      drawShape(context, x!, y!, radius!, STAR);
    }

    context.font = `700 104px ${handFont}`;
    goldText(context, months === 1 ? "1 mes juntos" : `${months} meses juntos`, center + 40, 1664, 104);
  });
}

function paintHeart(months: number, handFont: string): CanvasTexture {
  return paint(256, 256, (context) => {
    const size = months > 99 ? 120 : 164;
    context.font = `700 ${size}px ${handFont}`;
    goldText(context, String(months), 122, 122, size);
  });
}
