(function () {
  const canvas = document.getElementById("gameCanvas");
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });

  const dom = {
    carGrid: document.getElementById("carGrid"),
    carDetails: document.getElementById("carDetails"),
    timeModeButtons: document.getElementById("timeModeButtons"),
    speedValue: document.getElementById("speedValue"),
    comboValue: document.getElementById("comboValue"),
    scoreValue: document.getElementById("scoreValue"),
    cameraValue: document.getElementById("cameraValue"),
    timeValue: document.getElementById("timeValue"),
    carNameValue: document.getElementById("carNameValue"),
    trackValue: document.getElementById("trackValue"),
    driftValue: document.getElementById("driftValue"),
    modeValue: document.getElementById("modeValue"),
  };

  if (!gl) {
    dom.carDetails.innerHTML =
      "<h2>WebGL required</h2><p>This prototype needs WebGL enabled in your browser to render the 3D scene.</p>";
    return;
  }

  const CAMERA_MODES = ["Chase", "Wide", "Overhead"];
  const IDENTITY_MATRIX = mat4Identity();
  const TRACK_SETTINGS = {
    sampleCount: 320,
    boundary: 188,
    roadHalfWidth: 12.8,
    shoulderHalfWidth: 16.5,
    lineHalfWidth: 0.42,
    markerOffset: 15.2,
  };
  const TIME_MODES = [
    {
      id: "day",
      name: "Day",
      clearColor: [0.65, 0.83, 0.98],
      fogColor: [0.72, 0.84, 0.96],
      lightDir: normalize3([-0.48, 1.1, 0.24]),
      tint: [1.08, 1.08, 1.04],
      exposure: 1.12,
      glowBoost: 0.18,
    },
    {
      id: "sunset",
      name: "Sunset",
      clearColor: [0.84, 0.44, 0.28],
      fogColor: [0.72, 0.42, 0.29],
      lightDir: normalize3([-0.72, 0.58, 0.16]),
      tint: [1.08, 0.86, 0.72],
      exposure: 0.98,
      glowBoost: 0.34,
    },
    {
      id: "night",
      name: "Night",
      clearColor: [0.03, 0.06, 0.1],
      fogColor: [0.03, 0.06, 0.1],
      lightDir: normalize3([0.35, 0.82, 0.28]),
      tint: [0.76, 0.84, 1.02],
      exposure: 0.7,
      glowBoost: 0.76,
    },
  ];
  const PREVENT_DEFAULT_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "KeyW",
    "KeyS",
    "KeyA",
    "KeyD",
    "KeyC",
    "KeyT",
    "KeyR",
    "ShiftLeft",
    "ShiftRight",
  ]);

  const CAR_PRESETS = [
    {
      id: "corvette-c5",
      name: "Corvette C5",
      blurb: "Long-hood V8 pull with a stable rear that still likes to skate.",
      subtitle: "Front-engine icon",
      stats: { acceleration: 89, grip: 80, drift: 76 },
      physics: {
        acceleration: 24,
        brakePower: 25,
        maxSpeed: 45,
        steerGrip: 2.75,
        lateralGrip: 8.8,
        driftHold: 2.75,
        rollingDrag: 0.46,
        engineDrag: 0.08,
      },
      shape: {
        width: 1.86,
        height: 1.16,
        length: 4.55,
        wheelBase: 2.66,
        wheelRadius: 0.34,
        hood: 0.36,
        cabin: 0.24,
        rear: 0.2,
        roofHeight: 0.26,
        roofWidth: 0.58,
        spoiler: 0.08,
      },
      colors: {
        body: [0.08, 0.08, 0.09],
        highlight: [0.17, 0.17, 0.18],
      },
    },
    {
      id: "bmw-m3",
      name: "BMW M3",
      blurb: "Balanced and composed, with quick rotation when you commit.",
      subtitle: "Precision coupe",
      stats: { acceleration: 83, grip: 92, drift: 72 },
      physics: {
        acceleration: 22,
        brakePower: 25,
        maxSpeed: 43,
        steerGrip: 3.05,
        lateralGrip: 10.2,
        driftHold: 2.35,
        rollingDrag: 0.5,
        engineDrag: 0.09,
      },
      shape: {
        width: 1.8,
        height: 1.32,
        length: 4.48,
        wheelBase: 2.72,
        wheelRadius: 0.33,
        hood: 0.3,
        cabin: 0.28,
        rear: 0.2,
        roofHeight: 0.34,
        roofWidth: 0.64,
        spoiler: 0.0,
      },
      colors: {
        body: [0.075, 0.075, 0.08],
        highlight: [0.16, 0.16, 0.17],
      },
    },
    {
      id: "supra-mk4",
      name: "Supra MK4",
      blurb: "Fast, planted, and happy to pour power into long smoky exits.",
      subtitle: "Turbo grand tourer",
      stats: { acceleration: 94, grip: 78, drift: 88 },
      physics: {
        acceleration: 25.5,
        brakePower: 26,
        maxSpeed: 46,
        steerGrip: 2.7,
        lateralGrip: 8.3,
        driftHold: 2.45,
        rollingDrag: 0.44,
        engineDrag: 0.075,
      },
      shape: {
        width: 1.82,
        height: 1.24,
        length: 4.51,
        wheelBase: 2.55,
        wheelRadius: 0.34,
        hood: 0.33,
        cabin: 0.24,
        rear: 0.21,
        roofHeight: 0.28,
        roofWidth: 0.6,
        spoiler: 0.11,
      },
      colors: {
        body: [0.07, 0.07, 0.075],
        highlight: [0.16, 0.16, 0.165],
      },
    },
    {
      id: "silvia-s14",
      name: "Silvia 240SX S14",
      blurb: "Compact and loose with the easiest angle-holding personality.",
      subtitle: "Lightweight drift hero",
      stats: { acceleration: 78, grip: 70, drift: 95 },
      physics: {
        acceleration: 21,
        brakePower: 24,
        maxSpeed: 41,
        steerGrip: 3.15,
        lateralGrip: 7.1,
        driftHold: 1.95,
        rollingDrag: 0.52,
        engineDrag: 0.1,
      },
      shape: {
        width: 1.73,
        height: 1.28,
        length: 4.43,
        wheelBase: 2.52,
        wheelRadius: 0.32,
        hood: 0.31,
        cabin: 0.25,
        rear: 0.2,
        roofHeight: 0.31,
        roofWidth: 0.62,
        spoiler: 0.05,
      },
      colors: {
        body: [0.065, 0.065, 0.07],
        highlight: [0.15, 0.15, 0.16],
      },
    },
  ];

  const program = createProgram(
    gl,
    [
      "attribute vec3 aPosition;",
      "attribute vec3 aNormal;",
      "uniform mat4 uProjection;",
      "uniform mat4 uView;",
      "uniform mat4 uModel;",
      "uniform vec3 uColor;",
      "uniform vec3 uLightDir;",
      "varying vec3 vColor;",
      "varying float vFog;",
      "void main() {",
      "  vec4 worldPos = uModel * vec4(aPosition, 1.0);",
      "  vec4 viewPos = uView * worldPos;",
      "  vec3 normal = normalize(mat3(uModel) * aNormal);",
      "  float diffuse = max(dot(normal, normalize(-uLightDir)), 0.0);",
      "  float skyBounce = max(dot(normal, vec3(0.0, 1.0, 0.0)), 0.0);",
      "  vColor = uColor * (0.34 + diffuse * 0.76 + skyBounce * 0.08);",
      "  float distanceFog = max((-viewPos.z - 20.0) / 175.0, 0.0);",
      "  vFog = clamp(distanceFog, 0.0, 1.0);",
      "  gl_Position = uProjection * viewPos;",
      "}",
    ].join("\n"),
    [
      "precision mediump float;",
      "uniform vec3 uFogColor;",
      "varying vec3 vColor;",
      "varying float vFog;",
      "void main() {",
      "  vec3 shaded = mix(vColor, uFogColor, vFog);",
      "  gl_FragColor = vec4(shaded, 1.0);",
      "}",
    ].join("\n")
  );

  const locations = {
    position: gl.getAttribLocation(program, "aPosition"),
    normal: gl.getAttribLocation(program, "aNormal"),
    projection: gl.getUniformLocation(program, "uProjection"),
    view: gl.getUniformLocation(program, "uView"),
    model: gl.getUniformLocation(program, "uModel"),
    color: gl.getUniformLocation(program, "uColor"),
    lightDir: gl.getUniformLocation(program, "uLightDir"),
    fogColor: gl.getUniformLocation(program, "uFogColor"),
  };

  const meshes = {
    box: createMesh(gl, createBoxData()),
    wedge: createMesh(gl, createWedgeData()),
    cylinder: createMesh(gl, createCylinderData(18)),
  };

  const scene = buildScene();
  const state = createInitialState();

  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(
    TIME_MODES[state.timeModeIndex].clearColor[0],
    TIME_MODES[state.timeModeIndex].clearColor[1],
    TIME_MODES[state.timeModeIndex].clearColor[2],
    1
  );

  setupUI();
  selectTimeMode(TIME_MODES[state.timeModeIndex].id);
  selectCar(CAR_PRESETS[0].id);
  resize();

  window.addEventListener("resize", resize);
  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp, { passive: false });

  requestAnimationFrame(frame);

  function createInitialState() {
    return {
      keys: Object.create(null),
      selectedCar: null,
      carModel: null,
      car: {
        position: [0, 0, 0],
        velocity: [0, 0, 0],
        heading: 0,
        yawVelocity: 0,
        steer: 0,
        roll: 0,
        pitch: 0,
        wheelSpin: 0,
      },
      score: 0,
      combo: 1,
      driftChain: 0,
      bestCombo: 1,
      driftMessage: "Warm the tires",
      trackMessage: "Lined up",
      modeMessage: "Grip",
      driftActive: false,
      cameraMode: 0,
      timeModeIndex: 2,
      cameraPosition: [0, 9, -16],
      cameraTarget: [0, 1, 0],
      cameraUp: [0, 1, 0],
      trackDistance: 0,
      lastTime: 0,
      viewProjection: {
        projection: mat4Identity(),
        view: mat4Identity(),
      },
    };
  }

  function setupUI() {
    CAR_PRESETS.forEach(function (preset) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "car-card";
      button.dataset.carId = preset.id;
      button.innerHTML =
        '<span class="car-name">' +
        preset.name +
        "</span>" +
        '<span class="car-copy">' +
        preset.subtitle +
        "</span>";
      button.addEventListener("click", function () {
        selectCar(preset.id);
      });
      dom.carGrid.appendChild(button);
    });

    TIME_MODES.forEach(function (mode) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "time-mode-button";
      button.dataset.modeId = mode.id;
      button.textContent = mode.name;
      button.addEventListener("click", function () {
        selectTimeMode(mode.id);
      });
      dom.timeModeButtons.appendChild(button);
    });
  }

  function selectCar(carId) {
    state.selectedCar = CAR_PRESETS.find(function (preset) {
      return preset.id === carId;
    }) || CAR_PRESETS[0];
    state.carModel = buildCarModel(state.selectedCar);
    resetCar();
    updateGaragePanel();
    updateHud();

    dom.carGrid.querySelectorAll(".car-card").forEach(function (button) {
      button.classList.toggle("active", button.dataset.carId === state.selectedCar.id);
    });
  }

  function updateGaragePanel() {
    const preset = state.selectedCar;
    dom.carDetails.innerHTML =
      "<h2>" +
      preset.name +
      "</h2>" +
      "<p>" +
      preset.blurb +
      "</p>" +
      renderStat("Acceleration", preset.stats.acceleration) +
      renderStat("Grip", preset.stats.grip) +
      renderStat("Drift Bias", preset.stats.drift);
  }

  function renderStat(label, value) {
    return (
      '<div class="stat-row">' +
      '<div class="stat-header">' +
      '<span class="stat-name">' +
      label +
      "</span>" +
      '<span class="stat-value">' +
      value +
      "</span>" +
      "</div>" +
      '<div class="stat-bar"><span style="width:' +
      value +
      '%;"></span></div>' +
      "</div>"
    );
  }

  function resetCar() {
    const spawn = scene.spawn;
    state.car.position = [spawn.point[0], 0, spawn.point[2]];
    state.car.velocity = [spawn.tangent[0] * 2.6, 0, spawn.tangent[2] * 2.6];
    state.car.heading = Math.atan2(spawn.tangent[0], spawn.tangent[2]);
    state.car.yawVelocity = 0;
    state.car.steer = 0;
    state.car.roll = 0;
    state.car.pitch = 0;
    state.car.wheelSpin = 0;
    state.driftActive = false;
    state.score = 0;
    state.combo = 1;
    state.driftChain = 0;
    state.bestCombo = 1;
    state.driftMessage = "Hold Shift to drift";
    state.trackMessage = "Ready for a warm-up lap";
    state.modeMessage = "Grip";
  }

  function selectTimeMode(modeId) {
    const nextIndex = TIME_MODES.findIndex(function (mode) {
      return mode.id === modeId;
    });
    state.timeModeIndex = nextIndex >= 0 ? nextIndex : 0;
    document.body.dataset.timeMode = TIME_MODES[state.timeModeIndex].id;
    updateHud();

    dom.timeModeButtons.querySelectorAll(".time-mode-button").forEach(function (button) {
      button.classList.toggle("active", button.dataset.modeId === TIME_MODES[state.timeModeIndex].id);
    });
  }

  function handleKeyDown(event) {
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }

    state.keys[event.code] = true;

    if (event.repeat) {
      return;
    }

    if (event.code === "KeyC") {
      state.cameraMode = (state.cameraMode + 1) % CAMERA_MODES.length;
      updateHud();
    } else if (event.code === "KeyT") {
      selectTimeMode(TIME_MODES[(state.timeModeIndex + 1) % TIME_MODES.length].id);
    } else if (event.code === "KeyR") {
      resetCar();
      updateHud();
    }
  }

  function handleKeyUp(event) {
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }

    state.keys[event.code] = false;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function frame(timestamp) {
    if (!state.lastTime) {
      state.lastTime = timestamp;
    }

    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.033);
    state.lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(frame);
  }

  function update(dt) {
    const car = state.car;
    const preset = state.selectedCar;
    const physics = preset.physics;

    const throttle =
      (state.keys.KeyW || state.keys.ArrowUp ? 1 : 0) -
      (state.keys.KeyS || state.keys.ArrowDown ? 1 : 0);
    const steerInput =
      (state.keys.KeyA ? 1 : 0) +
      (state.keys.ArrowRight ? 1 : 0) -
      (state.keys.KeyD ? 1 : 0) -
      (state.keys.ArrowLeft ? 1 : 0);
    const driftHeld = !!(state.keys.ShiftLeft || state.keys.ShiftRight);

    car.steer = damp(car.steer, steerInput, driftHeld ? 4.2 : 3.1, dt);

    const forward = headingVector(car.heading);
    const right = [forward[2], 0, -forward[0]];

    let forwardSpeed = dotXZ(car.velocity, forward);
    let lateralSpeed = dotXZ(car.velocity, right);
    const speedRatio = clamp(Math.abs(forwardSpeed) / physics.maxSpeed, 0, 1);

    if (throttle > 0) {
      forwardSpeed += physics.acceleration * dt;
    } else if (throttle < 0) {
      if (forwardSpeed > 1.2) {
        forwardSpeed -= physics.brakePower * dt;
      } else {
        forwardSpeed -= physics.acceleration * 0.62 * dt;
      }
    }

    const driftAllowed = driftHeld && Math.abs(forwardSpeed) > 8;
    const yawTarget =
      car.steer *
      physics.steerGrip *
      (driftAllowed ? 0.2 + speedRatio * 0.84 : 0.05 + speedRatio * 0.26) *
      Math.sign(forwardSpeed || 1);

    car.yawVelocity = damp(car.yawVelocity, yawTarget, driftAllowed ? 3.1 : 8.8, dt);
    car.heading += car.yawVelocity * dt;

    if (driftAllowed) {
      lateralSpeed += car.steer * (5.4 + Math.abs(forwardSpeed) * 0.22) * dt;
      lateralSpeed *= Math.exp(-dt * Math.max(physics.driftHold * 0.72, 1.25));
    } else {
      lateralSpeed *= Math.exp(-dt * (physics.lateralGrip * 2.35));
      lateralSpeed = damp(lateralSpeed, 0, physics.lateralGrip * 0.78, dt);
    }

    forwardSpeed *= Math.exp(
      -dt *
        (physics.rollingDrag +
          physics.engineDrag * (throttle === 0 ? 1.18 : 0.55) +
          (driftAllowed ? 0.28 : 0))
    );

    forwardSpeed = clamp(forwardSpeed, -physics.maxSpeed * 0.34, physics.maxSpeed);

    const newForward = headingVector(car.heading);
    const newRight = [newForward[2], 0, -newForward[0]];

    car.velocity[0] = newForward[0] * forwardSpeed + newRight[0] * lateralSpeed;
    car.velocity[2] = newForward[2] * forwardSpeed + newRight[2] * lateralSpeed;

    car.position[0] += car.velocity[0] * dt;
    car.position[2] += car.velocity[2] * dt;

    const boundary = TRACK_SETTINGS.boundary;
    if (Math.abs(car.position[0]) > boundary) {
      car.position[0] = clamp(car.position[0], -boundary, boundary);
      car.velocity[0] *= -0.18;
      car.velocity[2] *= 0.82;
    }
    if (Math.abs(car.position[2]) > boundary) {
      car.position[2] = clamp(car.position[2], -boundary, boundary);
      car.velocity[2] *= -0.18;
      car.velocity[0] *= 0.82;
    }

    car.wheelSpin += forwardSpeed * dt * 3.1;
    car.roll = damp(
      car.roll,
      clamp(-lateralSpeed * (driftAllowed ? 0.045 : 0.024), -0.22, 0.22),
      driftAllowed ? 4.6 : 6.6,
      dt
    );
    car.pitch = damp(
      car.pitch,
      clamp((throttle < 0 ? 1 : -1) * throttle * 0.024 - forwardSpeed * 0.0015, -0.06, 0.06),
      6.8,
      dt
    );

    const speed = Math.hypot(car.velocity[0], car.velocity[2]);
    const slipAngle = Math.abs(Math.atan2(lateralSpeed, Math.abs(forwardSpeed) + 0.2));
    const onTrack = getTrackInfo(car.position);
    const onRoad = onTrack.distance < TRACK_SETTINGS.roadHalfWidth + 1.8;
    state.trackDistance = onTrack.distance;
    state.driftActive = driftAllowed && speed > 8.5 && slipAngle > 0.14;

    if (state.driftActive) {
      const multiplier = onRoad ? 1.18 : 0.92;
      state.combo = clamp(damp(state.combo, 1 + slipAngle * 4.2 + speed / 22, 4.5, dt), 1, 6);
      state.score += slipAngle * speed * 18 * state.combo * multiplier * dt;
      state.driftChain += slipAngle * speed * 11 * dt;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.modeMessage = "Drift";

      if (state.combo > 3.6) {
        state.driftMessage = "Big angle locked";
      } else if (onRoad) {
        state.driftMessage = "Shift drift connected";
      } else {
        state.driftMessage = "Wide drift arc";
      }
    } else {
      state.combo = damp(state.combo, 1, 3.5, dt);
      state.driftChain = Math.max(0, state.driftChain - dt * 48);
      state.modeMessage = driftHeld ? "Drift Armed" : "Grip";
      if (speed < 2.5) {
        state.driftMessage = "Roll out";
      } else if (driftHeld && speed < 8) {
        state.driftMessage = "Need more speed";
      } else if (driftHeld) {
        state.driftMessage = "Shift held, waiting for angle";
      } else {
        state.driftMessage = "Hold Shift to drift";
      }
    }

    if (onTrack.distance < TRACK_SETTINGS.roadHalfWidth * 0.42) {
      state.trackMessage = "Center section";
    } else if (onRoad) {
      state.trackMessage = "On the circuit";
    } else {
      state.trackMessage = "Runoff zone";
    }

    updateCamera(dt, speed);
    updateHud();
  }

  function updateCamera(dt, speed) {
    const car = state.car;
    const forward = headingVector(car.heading);
    const velocityDir =
      speed > 1.2 ? normalize3([car.velocity[0], 0, car.velocity[2]]) : forward.slice();
    const chaseForward = normalize3(mix3(forward, velocityDir, 0.35));
    const right = [chaseForward[2], 0, -chaseForward[0]];
    const carFocus = [car.position[0], 1.15, car.position[2]];

    let desiredPosition;
    let desiredTarget;
    let desiredUp = [0, 1, 0];

    if (state.cameraMode === 0) {
      desiredPosition = add3(
        carFocus,
        add3(scale3(chaseForward, -10.5), add3([0, 4.4, 0], scale3(right, car.steer * 1.6)))
      );
      desiredTarget = add3(carFocus, add3(scale3(chaseForward, 6.4), [0, 0.9, 0]));
    } else if (state.cameraMode === 1) {
      desiredPosition = add3(
        carFocus,
        add3(scale3(chaseForward, -15.5), add3([0, 7.2, 0], scale3(right, 4.8)))
      );
      desiredTarget = add3(carFocus, [0, 0.6, 0]);
    } else {
      desiredPosition = add3(carFocus, [0.02, 25, 0.02]);
      desiredTarget = add3(carFocus, scale3(chaseForward, 2.5));
      desiredUp = [0, 0, -1];
    }

    state.cameraPosition = mix3(state.cameraPosition, desiredPosition, 1 - Math.exp(-dt * 4));
    state.cameraTarget = mix3(state.cameraTarget, desiredTarget, 1 - Math.exp(-dt * 5));
    state.cameraUp = mix3(state.cameraUp, desiredUp, 1 - Math.exp(-dt * 5));
  }

  function updateHud() {
    const speed = Math.hypot(state.car.velocity[0], state.car.velocity[2]);
    dom.speedValue.textContent = Math.round(speed * 7.4) + " mph";
    dom.comboValue.textContent = state.combo.toFixed(1) + "x";
    dom.scoreValue.textContent = Math.round(state.score).toLocaleString();
    dom.cameraValue.textContent = CAMERA_MODES[state.cameraMode];
    dom.timeValue.textContent = TIME_MODES[state.timeModeIndex].name;
    dom.carNameValue.textContent = state.selectedCar ? state.selectedCar.name : "Loading";
    dom.trackValue.textContent = state.trackMessage;
    dom.driftValue.textContent = state.driftMessage;
    dom.modeValue.textContent = state.modeMessage;
  }

  function render() {
    const timeMode = TIME_MODES[state.timeModeIndex];
    const aspect = canvas.width / Math.max(canvas.height, 1);
    state.viewProjection.projection = mat4Perspective(58 * (Math.PI / 180), aspect, 0.1, 420);
    state.viewProjection.view = mat4LookAt(
      state.cameraPosition,
      state.cameraTarget,
      normalize3(state.cameraUp)
    );

    gl.clearColor(timeMode.clearColor[0], timeMode.clearColor[1], timeMode.clearColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);

    gl.uniformMatrix4fv(locations.projection, false, state.viewProjection.projection);
    gl.uniformMatrix4fv(locations.view, false, state.viewProjection.view);
    gl.uniform3fv(locations.lightDir, timeMode.lightDir);
    gl.uniform3fv(locations.fogColor, timeMode.fogColor);

    scene.staticDraws.forEach(function (item) {
      drawMesh(item.mesh, item.model, shadeColor(item.color, timeMode, item.glow || 0));
    });

    const car = state.car;
    const carTransform = composeMatrix(
      [car.position[0], 0, car.position[2]],
      [car.pitch, car.heading, car.roll],
      [1, 1, 1]
    );

    const shadowMatrix = composeMatrix(
      [car.position[0], 0.03, car.position[2]],
      [0, car.heading, 0],
      state.carModel.shadowScale
    );
    drawMesh(meshes.box, shadowMatrix, shadeColor([0.02, 0.024, 0.03], timeMode, 0));

    state.carModel.staticParts.forEach(function (part) {
      drawMesh(
        meshes[part.mesh],
        mat4Multiply(carTransform, part.localMatrix),
        shadeColor(part.color, timeMode, part.glow || 0)
      );
    });

    state.carModel.wheels.forEach(function (wheel) {
      const steerAngle = wheel.front ? car.steer * 0.55 : 0;
      const wheelMatrix = composeMatrix(
        wheel.position,
        [car.wheelSpin, steerAngle, 0],
        wheel.scale
      );
      drawMesh(
        meshes.cylinder,
        mat4Multiply(carTransform, wheelMatrix),
        shadeColor(wheel.color, timeMode, wheel.glow || 0)
      );
    });
  }

  function drawMesh(mesh, modelMatrix, color) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.positionBuffer);
    gl.vertexAttribPointer(locations.position, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(locations.position);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normalBuffer);
    gl.vertexAttribPointer(locations.normal, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(locations.normal);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
    gl.uniformMatrix4fv(locations.model, false, modelMatrix);
    gl.uniform3fv(locations.color, color);
    gl.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  function buildScene() {
    const staticDraws = [];
    const shoulder = createTrackRibbon(
      TRACK_SETTINGS.sampleCount,
      TRACK_SETTINGS.shoulderHalfWidth,
      0.025
    );
    const road = createTrackRibbon(TRACK_SETTINGS.sampleCount, TRACK_SETTINGS.roadHalfWidth, 0.045);
    const line = createTrackRibbon(TRACK_SETTINGS.sampleCount, TRACK_SETTINGS.lineHalfWidth, 0.07);

    staticDraws.push({
      mesh: createMesh(gl, shoulder.meshData),
      model: IDENTITY_MATRIX,
      color: [0.09, 0.095, 0.104],
    });
    staticDraws.push({
      mesh: createMesh(gl, road.meshData),
      model: IDENTITY_MATRIX,
      color: [0.13, 0.135, 0.145],
    });
    staticDraws.push({
      mesh: createMesh(gl, line.meshData),
      model: IDENTITY_MATRIX,
      color: [0.83, 0.86, 0.92],
      glow: 0.05,
    });

    staticDraws.push({
      mesh: meshes.box,
      model: composeMatrix([0, -0.3, 0], [0, 0, 0], [430, 0.45, 430]),
      color: [0.11, 0.13, 0.16],
    });

    const barrierColor = [0.15, 0.17, 0.2];
    staticDraws.push({
      mesh: meshes.box,
      model: composeMatrix([0, 0.8, TRACK_SETTINGS.boundary + 8], [0, 0, 0], [404, 1.2, 1.6]),
      color: barrierColor,
    });
    staticDraws.push({
      mesh: meshes.box,
      model: composeMatrix([0, 0.8, -TRACK_SETTINGS.boundary - 8], [0, 0, 0], [404, 1.2, 1.6]),
      color: barrierColor,
    });
    staticDraws.push({
      mesh: meshes.box,
      model: composeMatrix([TRACK_SETTINGS.boundary + 8, 0.8, 0], [0, 0, 0], [1.6, 1.2, 404]),
      color: barrierColor,
    });
    staticDraws.push({
      mesh: meshes.box,
      model: composeMatrix([-TRACK_SETTINGS.boundary - 8, 0.8, 0], [0, 0, 0], [1.6, 1.2, 404]),
      color: barrierColor,
    });

    road.samples.forEach(function (sample, index) {
      if (index % 10 !== 0) {
        return;
      }

      const markerScale = [0.45, 0.95, 0.45];
      const leftPos = add3(sample.point, scale3(sample.side, TRACK_SETTINGS.markerOffset));
      const rightPos = add3(sample.point, scale3(sample.side, -TRACK_SETTINGS.markerOffset));

      staticDraws.push({
        mesh: meshes.box,
        model: composeMatrix([leftPos[0], 0.6, leftPos[2]], [0, 0, 0], markerScale),
        color: index % 16 === 0 ? [0.86, 0.36, 0.28] : [0.92, 0.92, 0.95],
        glow: 0.04,
      });
      staticDraws.push({
        mesh: meshes.box,
        model: composeMatrix([rightPos[0], 0.6, rightPos[2]], [0, 0, 0], markerScale),
        color: index % 16 === 0 ? [0.86, 0.36, 0.28] : [0.92, 0.92, 0.95],
        glow: 0.04,
      });
    });

    const startSample = road.samples[42];
    staticDraws.push({
      mesh: meshes.box,
      model: composeMatrix(
        [startSample.point[0], 5.6, startSample.point[2]],
        [0, Math.atan2(startSample.tangent[0], startSample.tangent[2]), 0],
        [TRACK_SETTINGS.roadHalfWidth * 2.25, 0.28, 0.7]
      ),
      color: [0.72, 0.74, 0.78],
      glow: 0.05,
    });

    createSkyline().forEach(function (building) {
      staticDraws.push(building);
    });

    return {
      staticDraws: staticDraws,
      trackSamples: road.samples,
      spawn: road.samples[42],
    };
  }

  function createSkyline() {
    const draws = [];
    let seed = 18;

    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (let i = 0; i < 34; i += 1) {
      const side = i % 4;
      const height = 10 + random() * 34;
      const width = 5 + random() * 9;
      const depth = 5 + random() * 9;
      const offset = -176 + i * 11 + random() * 10;

      let position;
      if (side === 0) {
        position = [offset, height * 0.5 - 0.3, 154 + random() * 16];
      } else if (side === 1) {
        position = [offset, height * 0.5 - 0.3, -154 - random() * 16];
      } else if (side === 2) {
        position = [154 + random() * 16, height * 0.5 - 0.3, offset];
      } else {
        position = [-154 - random() * 16, height * 0.5 - 0.3, offset];
      }

      draws.push({
        mesh: meshes.box,
        model: composeMatrix(position, [0, random() * 0.08, 0], [width, height, depth]),
        color: [
          0.075 + random() * 0.03,
          0.088 + random() * 0.05,
          0.12 + random() * 0.05,
        ],
      });
    }

    return draws;
  }

  function buildCarModel(preset) {
    const shape = preset.shape;
    const bodyColor = preset.colors.body;
    const highlightColor = preset.colors.highlight;
    const glassColor = [0.11, 0.13, 0.16];
    const trimColor = [0.18, 0.19, 0.2];
    const wheelColor = [0.07, 0.07, 0.075];
    const headlightColor = [0.9, 0.92, 0.98];
    const taillightColor = [0.8, 0.18, 0.16];

    const bodyHeight = shape.height * 0.34;
    const roofHeight = shape.height * shape.roofHeight;
    const hoodLength = shape.length * shape.hood;
    const cabinLength = shape.length * shape.cabin;
    const rearLength = shape.length * shape.rear;
    const wheelY = shape.wheelRadius;

    const frontAxle = shape.wheelBase * 0.5;
    const rearAxle = -shape.wheelBase * 0.5;
    const halfTrack = shape.width * 0.42;
    const wheelScale = [shape.width * 0.11, shape.wheelRadius, shape.wheelRadius];
    const parts = [];
    let cabinShift = -shape.length * 0.04;

    function addPart(mesh, position, rotation, scale, color, glow) {
      parts.push(makePart(mesh, position, rotation, scale, color, glow));
    }

    function addSymmetricBoxes(positionZ, positionY, scale, color, offsetX, glow) {
      addPart("box", [offsetX, positionY, positionZ], [0, 0, 0], scale, color, glow);
      addPart("box", [-offsetX, positionY, positionZ], [0, 0, 0], scale, color, glow);
    }

    addPart(
      "box",
      [0, wheelY + bodyHeight * 0.16, 0],
      [0, 0, 0],
      [shape.width * 0.88, shape.height * 0.05, shape.length * 0.74],
      trimColor
    );
    addPart(
      "box",
      [0, wheelY + bodyHeight * 0.5, -shape.length * 0.01],
      [0, 0, 0],
      [shape.width * 0.92, bodyHeight * 0.5, shape.length * 0.52],
      bodyColor
    );
    addPart(
      "wedge",
      [0, wheelY + bodyHeight * 0.58, shape.length * 0.22],
      [0, 0, 0],
      [shape.width * 0.82, shape.height * 0.24, hoodLength],
      bodyColor
    );
    addPart(
      "box",
      [0, wheelY + bodyHeight * 0.26, shape.length * 0.4],
      [0, 0, 0],
      [shape.width * 0.82, shape.height * 0.12, shape.length * 0.12],
      highlightColor
    );
    addPart(
      "box",
      [0, wheelY + bodyHeight * 0.27, -shape.length * 0.4],
      [0, 0, 0],
      [shape.width * 0.8, shape.height * 0.12, shape.length * 0.12],
      highlightColor
    );
    addPart(
      "box",
      [0, wheelY + bodyHeight + roofHeight * 0.56, cabinShift],
      [0, 0, 0],
      [shape.width * shape.roofWidth, roofHeight, cabinLength],
      glassColor
    );
    addPart(
      "box",
      [0, wheelY + bodyHeight + roofHeight * 1.02, cabinShift],
      [0, 0, 0],
      [shape.width * shape.roofWidth * 0.72, roofHeight * 0.08, cabinLength * 0.78],
      highlightColor
    );
    addSymmetricBoxes(
      0,
      wheelY + bodyHeight * 0.18,
      [shape.width * 0.08, bodyHeight * 0.08, shape.length * 0.64],
      trimColor,
      shape.width * 0.37
    );
    [frontAxle, rearAxle].forEach(function (axle) {
      addSymmetricBoxes(
        axle,
        wheelY + bodyHeight * 0.42,
        [shape.width * 0.18, bodyHeight * 0.36, shape.length * 0.18],
        bodyColor,
        halfTrack * 0.93
      );
    });
    addSymmetricBoxes(
      shape.length * 0.07,
      wheelY + bodyHeight + roofHeight * 0.55,
      [shape.width * 0.045, roofHeight * 0.16, 0.08],
      trimColor,
      shape.width * 0.36
    );
    addSymmetricBoxes(
      shape.length * 0.47,
      wheelY + bodyHeight * 0.63,
      [shape.width * 0.12, shape.height * 0.055, 0.05],
      headlightColor,
      shape.width * 0.27,
      0.16
    );
    addSymmetricBoxes(
      -shape.length * 0.47,
      wheelY + bodyHeight * 0.62,
      [shape.width * 0.12, shape.height * 0.055, 0.05],
      taillightColor,
      shape.width * 0.25,
      0.12
    );

    if (preset.id === "corvette-c5") {
      parts[5] = makePart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.56, -shape.length * 0.09],
        [0, 0, 0],
        [shape.width * 0.56, roofHeight * 0.9, cabinLength * 0.9],
        glassColor
      );
      parts[6] = makePart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 1.02, -shape.length * 0.09],
        [0, 0, 0],
        [shape.width * 0.38, roofHeight * 0.08, cabinLength * 0.7],
        highlightColor
      );
      addPart(
        "wedge",
        [0, wheelY + bodyHeight * 0.62, -shape.length * 0.28],
        [0, Math.PI, 0],
        [shape.width * 0.86, shape.height * 0.18, rearLength * 1.15],
        highlightColor
      );
      addSymmetricBoxes(
        -shape.length * 0.18,
        wheelY + bodyHeight * 0.56,
        [shape.width * 0.15, bodyHeight * 0.28, shape.length * 0.24],
        highlightColor,
        shape.width * 0.28
      );
      addSymmetricBoxes(
        shape.length * 0.03,
        wheelY + bodyHeight * 0.4,
        [0.04, bodyHeight * 0.14, 0.16],
        trimColor,
        shape.width * 0.36
      );
      addSymmetricBoxes(
        -shape.length * 0.47,
        wheelY + bodyHeight * 0.62,
        [shape.width * 0.07, shape.height * 0.055, 0.05],
        taillightColor,
        shape.width * 0.08,
        0.12
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.44, -shape.length * 0.41],
        [0, 0, 0],
        [shape.width * 0.44, shape.height * 0.05, 0.08],
        trimColor
      );
    } else if (preset.id === "bmw-m3") {
      addPart(
        "box",
        [0, wheelY + bodyHeight * 0.62, -shape.length * 0.28],
        [0, 0, 0],
        [shape.width * 0.82, bodyHeight * 0.22, rearLength],
        bodyColor
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight * 0.72, shape.length * 0.1],
        [0, 0, 0],
        [shape.width * 0.72, bodyHeight * 0.1, hoodLength * 0.82],
        highlightColor
      );
      addSymmetricBoxes(
        shape.length * 0.47,
        wheelY + bodyHeight * 0.46,
        [shape.width * 0.055, bodyHeight * 0.18, 0.04],
        trimColor,
        shape.width * 0.08
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight * 0.43, shape.length * 0.47],
        [0, 0, 0],
        [shape.width * 0.08, bodyHeight * 0.16, 0.04],
        trimColor
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.44, -shape.length * 0.39],
        [0, 0, 0],
        [shape.width * 0.36, shape.height * 0.035, 0.08],
        trimColor
      );
    } else if (preset.id === "supra-mk4") {
      addPart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.8, -shape.length * 0.03],
        [0, 0, 0],
        [shape.width * 0.48, roofHeight * 0.28, cabinLength * 0.64],
        glassColor
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight * 0.58, -shape.length * 0.17],
        [0, 0, 0],
        [shape.width * 0.9, bodyHeight * 0.34, shape.length * 0.26],
        highlightColor
      );
      addPart(
        "wedge",
        [0, wheelY + bodyHeight * 0.63, -shape.length * 0.31],
        [0, Math.PI, 0],
        [shape.width * 0.88, shape.height * 0.2, rearLength * 1.2],
        highlightColor
      );
      addSymmetricBoxes(
        -shape.length * 0.39,
        wheelY + bodyHeight + roofHeight * 0.5,
        [0.05, roofHeight * 0.5, 0.05],
        trimColor,
        shape.width * 0.18
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.74, -shape.length * 0.39],
        [0, 0, 0],
        [shape.width * 0.52, shape.height * 0.055, 0.08],
        trimColor
      );
    } else if (preset.id === "silvia-s14") {
      addPart(
        "box",
        [0, wheelY + bodyHeight * 0.57, -shape.length * 0.28],
        [0, 0, 0],
        [shape.width * 0.82, bodyHeight * 0.18, rearLength * 0.95],
        highlightColor
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight * 0.19, shape.length * 0.46],
        [0, 0, 0],
        [shape.width * 0.76, bodyHeight * 0.08, 0.08],
        trimColor
      );
      addPart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.44, -shape.length * 0.4],
        [0, 0, 0],
        [shape.width * 0.34, shape.height * 0.04, 0.08],
        trimColor
      );
      addSymmetricBoxes(
        shape.length * 0.47,
        wheelY + bodyHeight * 0.63,
        [shape.width * 0.1, shape.height * 0.05, 0.05],
        headlightColor,
        shape.width * 0.2,
        0.14
      );
    }

    if (shape.spoiler > 0.01 && preset.id !== "supra-mk4") {
      addPart(
        "box",
        [0, wheelY + bodyHeight + roofHeight * 0.44, -shape.length * 0.4],
        [0, 0, 0],
        [shape.width * 0.42, shape.height * shape.spoiler, 0.08],
        trimColor
      );
    }

    return {
      staticParts: parts,
      wheels: [
        { front: true, position: [halfTrack, wheelY, frontAxle], scale: wheelScale, color: wheelColor },
        { front: true, position: [-halfTrack, wheelY, frontAxle], scale: wheelScale, color: wheelColor },
        { front: false, position: [halfTrack, wheelY, rearAxle], scale: wheelScale, color: wheelColor },
        { front: false, position: [-halfTrack, wheelY, rearAxle], scale: wheelScale, color: wheelColor },
      ],
      shadowScale: [shape.width * 1.12, 0.02, shape.length * 1.24],
    };
  }

  function makePart(mesh, position, rotation, scale, color, glow) {
    return {
      mesh: mesh,
      color: color,
      glow: glow || 0,
      localMatrix: composeMatrix(position, rotation, scale),
    };
  }

  function getTrackInfo(position) {
    let bestDistanceSq = Number.POSITIVE_INFINITY;
    let bestSample = scene.trackSamples[0];

    for (let index = 0; index < scene.trackSamples.length; index += 2) {
      const sample = scene.trackSamples[index];
      const dx = position[0] - sample.point[0];
      const dz = position[2] - sample.point[2];
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq < bestDistanceSq) {
        bestDistanceSq = distanceSq;
        bestSample = sample;
      }
    }

    return {
      distance: Math.sqrt(bestDistanceSq),
      tangent: bestSample.tangent,
      side: bestSample.side,
    };
  }

  function createTrackRibbon(sampleCount, halfWidth, y) {
    const positions = [];
    const normals = [];
    const indices = [];
    const samples = [];
    const delta = (Math.PI * 2) / sampleCount;

    for (let i = 0; i <= sampleCount; i += 1) {
      const t = i * delta;
      const point = trackPoint(t);
      const prev = trackPoint(t - delta * 0.5);
      const next = trackPoint(t + delta * 0.5);
      const tangent = normalize3(sub3(next, prev));
      const side = normalize3(cross3([0, 1, 0], tangent));
      const left = add3(point, scale3(side, halfWidth));
      const right = add3(point, scale3(side, -halfWidth));

      positions.push(left[0], y, left[2], right[0], y, right[2]);
      normals.push(0, 1, 0, 0, 1, 0);
      samples.push({
        point: [point[0], y, point[2]],
        tangent: tangent,
        side: side,
      });
    }

    for (let i = 0; i < sampleCount; i += 1) {
      const offset = i * 2;
      indices.push(offset, offset + 1, offset + 2, offset + 1, offset + 3, offset + 2);
    }

    return {
      meshData: {
        positions: positions,
        normals: normals,
        indices: indices,
      },
      samples: samples,
    };
  }

  function trackPoint(t) {
    const x = Math.sin(t) * 72 + Math.sin(t * 2) * 18 + Math.sin(t * 4) * 4;
    const z = Math.cos(t) * 56 + Math.sin(t * 3) * 14 + Math.cos(t * 2) * 8;
    return [x, 0, z];
  }

  function headingVector(angle) {
    return [Math.sin(angle), 0, Math.cos(angle)];
  }

  function dotXZ(a, b) {
    return a[0] * b[0] + a[2] * b[2];
  }

  function damp(current, target, lambda, dt) {
    return lerp(current, target, 1 - Math.exp(-lambda * dt));
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function shadeColor(color, timeMode, glow) {
    return [
      clamp(color[0] * timeMode.tint[0] * timeMode.exposure + glow * timeMode.glowBoost, 0, 1),
      clamp(
        color[1] * timeMode.tint[1] * timeMode.exposure + glow * timeMode.glowBoost * 0.96,
        0,
        1
      ),
      clamp(
        color[2] * timeMode.tint[2] * timeMode.exposure + glow * (timeMode.glowBoost + 0.05),
        0,
        1
      ),
    ];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function add3(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  function sub3(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function scale3(vector, amount) {
    return [vector[0] * amount, vector[1] * amount, vector[2] * amount];
  }

  function mix3(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  function dot3(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function normalize3(vector) {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  }

  function mat4Identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    const a00 = a[0];
    const a01 = a[1];
    const a02 = a[2];
    const a03 = a[3];
    const a10 = a[4];
    const a11 = a[5];
    const a12 = a[6];
    const a13 = a[7];
    const a20 = a[8];
    const a21 = a[9];
    const a22 = a[10];
    const a23 = a[11];
    const a30 = a[12];
    const a31 = a[13];
    const a32 = a[14];
    const a33 = a[15];

    let b0 = b[0];
    let b1 = b[1];
    let b2 = b[2];
    let b3 = b[3];
    out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[4];
    b1 = b[5];
    b2 = b[6];
    b3 = b[7];
    out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[8];
    b1 = b[9];
    b2 = b[10];
    b3 = b[11];
    out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[12];
    b1 = b[13];
    b2 = b[14];
    b3 = b[15];
    out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return out;
  }

  function mat4Translation(vector) {
    const out = mat4Identity();
    out[12] = vector[0];
    out[13] = vector[1];
    out[14] = vector[2];
    return out;
  }

  function mat4Scale(vector) {
    const out = mat4Identity();
    out[0] = vector[0];
    out[5] = vector[1];
    out[10] = vector[2];
    return out;
  }

  function mat4RotationX(angle) {
    const out = mat4Identity();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    out[5] = c;
    out[6] = s;
    out[9] = -s;
    out[10] = c;
    return out;
  }

  function mat4RotationY(angle) {
    const out = mat4Identity();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    out[0] = c;
    out[2] = -s;
    out[8] = s;
    out[10] = c;
    return out;
  }

  function mat4RotationZ(angle) {
    const out = mat4Identity();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    out[0] = c;
    out[1] = s;
    out[4] = -s;
    out[5] = c;
    return out;
  }

  function composeMatrix(position, rotation, scale) {
    let matrix = mat4Translation(position || [0, 0, 0]);
    if (rotation && rotation[1]) {
      matrix = mat4Multiply(matrix, mat4RotationY(rotation[1]));
    }
    if (rotation && rotation[0]) {
      matrix = mat4Multiply(matrix, mat4RotationX(rotation[0]));
    }
    if (rotation && rotation[2]) {
      matrix = mat4Multiply(matrix, mat4RotationZ(rotation[2]));
    }
    if (scale) {
      matrix = mat4Multiply(matrix, mat4Scale(scale));
    }
    return matrix;
  }

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }

  function mat4LookAt(eye, center, up) {
    const zAxis = normalize3(sub3(eye, center));
    const xAxis = normalize3(cross3(up, zAxis));
    const yAxis = cross3(zAxis, xAxis);

    return new Float32Array([
      xAxis[0], yAxis[0], zAxis[0], 0,
      xAxis[1], yAxis[1], zAxis[1], 0,
      xAxis[2], yAxis[2], zAxis[2], 0,
      -dot3(xAxis, eye), -dot3(yAxis, eye), -dot3(zAxis, eye), 1,
    ]);
  }

  function createProgram(glContext, vertexSource, fragmentSource) {
    const vertexShader = compileShader(glContext, glContext.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(glContext, glContext.FRAGMENT_SHADER, fragmentSource);
    const shaderProgram = glContext.createProgram();

    glContext.attachShader(shaderProgram, vertexShader);
    glContext.attachShader(shaderProgram, fragmentShader);
    glContext.linkProgram(shaderProgram);

    if (!glContext.getProgramParameter(shaderProgram, glContext.LINK_STATUS)) {
      throw new Error(glContext.getProgramInfoLog(shaderProgram) || "Failed to link shader program");
    }

    return shaderProgram;
  }

  function compileShader(glContext, type, source) {
    const shader = glContext.createShader(type);
    glContext.shaderSource(shader, source);
    glContext.compileShader(shader);

    if (!glContext.getShaderParameter(shader, glContext.COMPILE_STATUS)) {
      throw new Error(glContext.getShaderInfoLog(shader) || "Failed to compile shader");
    }

    return shader;
  }

  function createMesh(glContext, data) {
    const mesh = {
      positionBuffer: glContext.createBuffer(),
      normalBuffer: glContext.createBuffer(),
      indexBuffer: glContext.createBuffer(),
      indexCount: data.indices.length,
    };

    glContext.bindBuffer(glContext.ARRAY_BUFFER, mesh.positionBuffer);
    glContext.bufferData(glContext.ARRAY_BUFFER, new Float32Array(data.positions), glContext.STATIC_DRAW);

    glContext.bindBuffer(glContext.ARRAY_BUFFER, mesh.normalBuffer);
    glContext.bufferData(glContext.ARRAY_BUFFER, new Float32Array(data.normals), glContext.STATIC_DRAW);

    glContext.bindBuffer(glContext.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
    glContext.bufferData(
      glContext.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(data.indices),
      glContext.STATIC_DRAW
    );

    return mesh;
  }

  function createMeshBuilder() {
    return { positions: [], normals: [], indices: [] };
  }

  function pushFace(builder, vertices) {
    const start = builder.positions.length / 3;
    const normal = normalize3(cross3(sub3(vertices[1], vertices[0]), sub3(vertices[2], vertices[0])));

    vertices.forEach(function (vertex) {
      builder.positions.push(vertex[0], vertex[1], vertex[2]);
      builder.normals.push(normal[0], normal[1], normal[2]);
    });

    for (let i = 1; i < vertices.length - 1; i += 1) {
      builder.indices.push(start, start + i, start + i + 1);
    }
  }

  function createBoxData() {
    const builder = createMeshBuilder();
    const a = [-0.5, -0.5, 0.5];
    const b = [0.5, -0.5, 0.5];
    const c = [0.5, 0.5, 0.5];
    const d = [-0.5, 0.5, 0.5];
    const e = [-0.5, -0.5, -0.5];
    const f = [0.5, -0.5, -0.5];
    const g = [0.5, 0.5, -0.5];
    const h = [-0.5, 0.5, -0.5];

    pushFace(builder, [a, b, c, d]);
    pushFace(builder, [e, h, g, f]);
    pushFace(builder, [d, c, g, h]);
    pushFace(builder, [e, f, b, a]);
    pushFace(builder, [b, f, g, c]);
    pushFace(builder, [e, a, d, h]);
    return builder;
  }

  function createWedgeData() {
    const builder = createMeshBuilder();
    const a = [-0.5, -0.5, 0.5];
    const b = [0.5, -0.5, 0.5];
    const c = [0.5, -0.5, -0.5];
    const d = [-0.5, -0.5, -0.5];
    const e = [-0.5, 0.5, -0.5];
    const f = [0.5, 0.5, -0.5];
    const g = [0.5, -0.05, 0.5];
    const h = [-0.5, -0.05, 0.5];

    pushFace(builder, [a, b, g, h]);
    pushFace(builder, [d, e, f, c]);
    pushFace(builder, [h, g, f, e]);
    pushFace(builder, [d, c, b, a]);
    pushFace(builder, [d, a, h, e]);
    pushFace(builder, [b, c, f, g]);
    return builder;
  }

  function createCylinderData(segments) {
    const builder = createMeshBuilder();
    const leftCap = [];
    const rightCap = [];

    for (let i = 0; i < segments; i += 1) {
      const angleA = (i / segments) * Math.PI * 2;
      const angleB = ((i + 1) / segments) * Math.PI * 2;
      const a = [-0.5, Math.cos(angleA) * 0.5, Math.sin(angleA) * 0.5];
      const b = [-0.5, Math.cos(angleB) * 0.5, Math.sin(angleB) * 0.5];
      const c = [0.5, Math.cos(angleB) * 0.5, Math.sin(angleB) * 0.5];
      const d = [0.5, Math.cos(angleA) * 0.5, Math.sin(angleA) * 0.5];
      pushFace(builder, [a, b, c, d]);
      leftCap.unshift(a);
      rightCap.push(d);
    }

    pushFace(builder, leftCap);
    pushFace(builder, rightCap);
    return builder;
  }
})();
