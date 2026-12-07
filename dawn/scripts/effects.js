const randomBetween = (a, b) => a + Math.random() * (b - a);

export function makeAtmosphere(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, frame = 0, previous = 0, running = false;
  let motes = [];

  const resize = new ResizeObserver(([entry]) => {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    width = entry.contentRect.width;
    height = entry.contentRect.height;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    motes = Array.from({ length: Math.min(58, Math.round(width / 14)) }, () => ({
      x: randomBetween(width * .17, width), y: randomBetween(0, height),
      size: randomBetween(.55, 1.9), speed: randomBetween(4, 20), phase: randomBetween(0, Math.PI * 2)
    }));
  });
  resize.observe(canvas);

  function tick(time) {
    if (!running) return;
    const dt = Math.min(45, time - (previous || time)) / 1000;
    previous = time;
    ctx.clearRect(0, 0, width, height);
    for (const mote of motes) {
      mote.x -= mote.speed * dt;
      mote.y -= (mote.speed * .3 + Math.cos(time * .0006 + mote.phase) * 3) * dt;
      if (mote.x < 0) mote.x = width;
      if (mote.y < 0) mote.y = height;
      ctx.fillStyle = 'rgba(248,197,127,' + (.13 + (Math.sin(time * .0014 + mote.phase) + 1) * .17) + ')';
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(tick);
  }

  return {
    start() {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      previous = 0;
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, width, height);
    }
  };
}

export function createSound() {
  let context, master, effect;
  let requested = false, ducked = false;

  function setup() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error('Web Audio is unavailable.');
    context = new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    effect = context.createGain();
    effect.gain.value = .14;
    effect.connect(context.destination);

    [55, 82.407, 110, 164.814].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      const modulation = context.createOscillator();
      const amount = context.createGain();
      oscillator.type = index === 3 ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      volume.gain.value = [.16, .1, .057, .022][index];
      modulation.frequency.value = .05 + index * .025;
      amount.gain.value = volume.gain.value * .29;
      modulation.connect(amount).connect(volume.gain);
      oscillator.connect(volume).connect(master);
      modulation.start();
      oscillator.start();
    });

    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let value = 0;
    for (let i = 0; i < samples.length; i++) {
      value = .98 * value + .02 * randomBetween(-1, 1);
      samples[i] = value;
    }
    const wind = context.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    wind.connect(filter).connect(master);
    wind.start();
  }

  function update() {
    if (!master) return;
    master.gain.setTargetAtTime(requested && !ducked && !document.hidden ? .22 : 0, context.currentTime, .17);
  }
  document.addEventListener('visibilitychange', update);

  return {
    async set(on) {
      if (on && !context) setup();
      requested = on;
      if (on && context.state !== 'running') await context.resume();
      update();
    },
    duck(on) { ducked = on; update(); },
    chime(notes = [440, 659.25]) {
      if (!requested || !context || ducked) return;
      const start = context.currentTime;
      notes.forEach((frequency, index) => {
        const sound = context.createOscillator();
        const envelope = context.createGain();
        const at = start + index * .09;
        sound.frequency.value = frequency;
        envelope.gain.value = .0001;
        envelope.gain.setValueAtTime(.0001, at);
        envelope.gain.exponentialRampToValueAtTime(.17, at + .018);
        envelope.gain.exponentialRampToValueAtTime(.0001, at + .48);
        sound.connect(envelope).connect(effect);
        sound.start(at);
        sound.stop(at + .51);
      });
    }
  };
}

export function makeScenario(canvas, reduced) {
  const ctx = canvas.getContext('2d');
  let rAF = 0;
  let current = [112, 0, 0];

  function shape(points, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    ctx.closePath();
    ctx.fill();
  }

  function student(x, phase, style) {
    const y = 254;
    const sway = Math.sin(phase) * 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(style.scale, style.scale);
    ctx.fillStyle = '#15121a65';
    ctx.beginPath();
    ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#26222b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-7, -43);
    ctx.lineTo(-8+sway, -4);
    ctx.moveTo(7, -43);
    ctx.lineTo(9-sway, -4);
    ctx.stroke();
    ctx.fillStyle = style.coat;
    ctx.beginPath();
    ctx.roundRect(-15, -81, 30, 43, [13, 13, 5, 5]);
    ctx.fill();
    ctx.strokeStyle = style.coat;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-11, -72);
    ctx.lineTo(-17-sway, -49);
    ctx.moveTo(11, -72);
    ctx.lineTo(17+sway, -49);
    ctx.stroke();
    ctx.fillStyle = style.skin;
    ctx.beginPath();
    ctx.arc(0, -92, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.ellipse(-1, -98, 10.8, 7, -.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(values, phase = 0) {
    const [x, warm, talk] = values;
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, '#252435');
    gradient.addColorStop(.73, '#564757');
    gradient.addColorStop(1, '#2c2632');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 640, 300);
    shape([[0,0],[267,81],[267,200],[0,281]], '#393349');
    shape([[640,0],[374,81],[374,200],[640,281]], '#463746');
    shape([[0,300],[0,261],[274,183],[370,183],[640,260],[640,300]], '#504050');
    shape([[0,0],[640,0],[365,93],[275,93]], '#292839');
    for (let i = 0; i < 5; i++) {
      const start = i * 47 + 14, y = i * 7;
      shape([[start,29+y],[start+37,38+y],[start+37,225-y],[start,236-y]], i % 2 ? '#585268' : '#49475e');
      shape([[start+6,51+y],[start+30,57+y],[start+30,65+y],[start+6,59+y]], '#7d7083');
      ctx.fillStyle = '#af91a3';
      ctx.fillRect(start+25, 144-y, 3, 7);
    }
    for (let i = 0; i < 5; i++) {
      const start = 640 - (i * 45 + 15), y = i * 9;
      shape([[start,32+y],[start-35,44+y],[start-35,151-y],[start,161-y]], '#a88485');
      shape([[start-4,38+y],[start-31,47+y],[start-31,146-y],[start-4,153-y]], '#d8a074');
    }
    shape([[285,94],[355,94],[355,186],[285,186]], '#726276');
    shape([[301,111],[339,111],[339,186],[301,186]], '#bb9688');
    ctx.strokeStyle = '#ad899538';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(320+i*17,191);
      ctx.lineTo(320+i*119,302);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,193,120,' + (.11 + warm * .23) + ')';
    shape([[616,78],[636,125],[405,274],[175,273]], ctx.fillStyle);
    shape([[553,89],[578,117],[343,255],[210,256]], ctx.fillStyle);
    if (warm) {
      const light = ctx.createRadialGradient(407, 183, 6, 407, 183, 175);
      light.addColorStop(0, 'rgba(255,202,126,' + warm * .39 + ')');
      light.addColorStop(1, '#f4b76b00');
      ctx.fillStyle = light;
      ctx.fillRect(160, 0, 480, 300);
    }
    student(409, 0, { scale: 1.04, coat: '#8378a4', skin: '#b98465', hair: '#362627' });
    if (x < 685) student(x, phase, { scale: 1.12, coat: '#bb805c', skin: '#8f654f', hair: '#2e2631' });
    if (talk > .04) {
      ctx.fillStyle = 'rgba(255,233,187,' + talk + ')';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(377+i*7, 141 - Math.sin(phase+i) * 1.5, 1.8, 0, Math.PI*2);
        ctx.fill();
      }
    }
  }

  const outcomes = {
    start: [112, 0, 0],
    check: [368, .64, 1],
    chat: [220, .27, .35],
    walk: [694, 0, 0],
    repair: [366, 1, 1],
    alone: [694, .07, 0]
  };

  draw(current);
  return (state) => {
    cancelAnimationFrame(rAF);
    const goal = outcomes[state];
    if (reduced.matches) {
      current = goal.slice();
      draw(current);
      return;
    }
    const before = current.slice();
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now-start)/820);
      const ease = t*t*(3-2*t);
      current = before.map((value, index) => value + (goal[index] - value) * ease);
      draw(current, t < 1 ? t * 24 : 0);
      if (t < 1) rAF = requestAnimationFrame(step);
    }
    rAF = requestAnimationFrame(step);
  };
}

export function celebrate(canvas, reduced) {
  if (reduced.matches) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.clientWidth;
  const height = canvas.height = canvas.clientHeight;
  const pieces = Array.from({ length: 44 }, () => ({
    x: randomBetween(width * .15, width * .85), y: randomBetween(20, 82),
    dx: randomBetween(-110,110), dy: randomBetween(-65,50), spin: randomBetween(-5,5)
  }));
  const start = performance.now();
  function tick(now) {
    const t = (now - start) / 1000;
    ctx.clearRect(0,0,width,height);
    if (t >= 1.3 || reduced.matches) return;
    ctx.globalAlpha = 1-t/1.3;
    for (const [index, bit] of pieces.entries()) {
      ctx.save();
      ctx.translate(bit.x + bit.dx*t, bit.y + bit.dy*t + 110*t*t);
      ctx.rotate(bit.spin*t);
      ctx.fillStyle = ['#f6d087','#e2a668','#efddb1'][index%3];
      ctx.fillRect(-2, -1, 4, 7);
      ctx.restore();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
