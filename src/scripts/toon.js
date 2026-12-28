/* global still -- in the head of index.html, because it is needed when no script arrives */
// The cartoon sloth: one painted picture that is bent softly (head, breath, paws), with a live face drawn on top.
// Every scene has its own small rig: where the head, eyes, mouth and paws are, in the picture's own pixels.
// A light can fall on him (s.light: its direction in the picture, its strength, its colour): the side of the head and of the back that
// faces it gets brighter, the far side darker, and every edge that faces it gets a bright rim. The painting has no depth, so the
// roundness is taken from the same soft shapes that move the head and the back.
const GL_BELLS = 6
const bellAt = (x, y, [cx, cy, sx, sy = sx]) =>
  Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2) / 2)
// The bend is smooth, so it is worked out only at the corners of a grid over the stage; the graphics card fills in between.
const TOON_VERT = `precision highp float;attribute vec2 a;uniform vec4 box;uniform vec2 px,size;uniform vec3 sun;uniform vec4 at[${GL_BELLS}];uniform vec3 mv[${GL_BELLS}];varying vec2 q;varying float lam;
void main(){vec2 p=(vec2(a.x+1.,1.-a.y)/2.*px-box.xy)/box.zw*size;q=p;for(int i=0;i<${GL_BELLS};i++){vec2 r=p-at[i].xy,d=r/at[i].zw;q-=exp(-dot(d,d)*.5)*(mv[i].xy+mv[i].z*vec2(-r.y,r.x));}
vec2 n=vec2(0);for(int i=0;i<3;i+=2){vec2 d=(q-at[i].xy)/(at[i].zw*2.3);n+=d*exp(-dot(d,d)*.5);}lam=dot(n,sun.xy);gl_Position=vec4(a,0,1);}`
// The bright rim has a hard edge, so it stays per pixel. The night colours come after the light. No colour may be brighter than its own alpha, or his lit edges come out too bright; the night only makes them darker.
const TOON_FRAG = `precision highp float;uniform sampler2D pic;uniform vec2 size;uniform vec3 sun,tone;uniform mat3 night;varying vec2 q;varying float lam;
void main(){vec2 t=q/size;if(t.x<0.||t.x>1.||t.y<0.||t.y>1.){gl_FragColor=vec4(0);return;}vec4 c=texture2D(pic,t);if(sun.z>0.&&c.a>0.){float rim=max(0.,c.a-texture2D(pic,t+sun.xy*7./size).a);c.rgb=min(c.rgb*(1.+sun.z*lam*.85)+tone*c.a*sun.z*(max(lam,0.)*.24+rim*.8),c.a);}gl_FragColor=vec4(c.rgb*night,c.a);}`
// The night colours: brightness, saturate and hue-rotate (in degrees) of a CSS filter as one matrix, three rows of three, worked out once instead
// of on every picture. The numbers are the standard's: https://www.w3.org/TR/filter-effects-1/#ShorthandEquivalents
const DAY = [1, 0, 0, 0, 1, 0, 0, 0, 1],
  GREY = [0.213, 0.715, 0.072],
  TURN = [-0.213, -0.715, 0.928, 0.143, 0.14, -0.283, -0.787, 0.715, 0.072]
const nightly = ([bright, full, hue]) => {
  const a = (hue * Math.PI) / 180
  return DAY.map((one, i) => {
    const grey = GREY[i % 3]
    return bright * (grey + full * (Math.cos(a) * (one - grey) + Math.sin(a) * TURN[i]))
  })
}
const tinted = (hex, m) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return `rgb(${[0, 3, 6].map((r) => m[r] * c[0] + m[r + 1] * c[1] + m[r + 2] * c[2]).join(' ')})`
}
const COLS = 80,
  ROWS = 48,
  CORNERS = [],
  CELLS = [] // two triangles per cell; the corners must stay under 65,536 for the 16-bit index
for (let y = 0; y <= ROWS; y++) {
  for (let x = 0; x <= COLS; x++) {
    CORNERS.push((x / COLS) * 2 - 1, (y / ROWS) * 2 - 1)
    if (x < COLS && y < ROWS) {
      const i = y * (COLS + 1) + x,
        j = i + COLS + 1
      CELLS.push(i, i + 1, j, j, i + 1, j + 1)
    }
  }
}
const mix2 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
// mouth: half width, height of the corners, depth of the two bows, how far it is open, tongue
export const MOUTHS = {
  smile: [106, -24, 34, 0, 0],
  calm: [100, -17, 31, 0, 0],
  sleep: [40, 3, 13, 0, 0],
  snore: [26, 5, 8, 0.1, 1],
  laugh: [112, -34, 30, 1, 0],
  yawn: [44, 5, 8, 1, 1],
}
const mouthPath = ([w, c, d, o, round]) => {
  if (round > 0.5) {
    const rx = 11 + o * 25,
      ry = 7 + o * 37,
      cy = 8 + ry
    return {
      bow: `M${-rx} ${cy}A${rx} ${ry} 0 1 1 ${rx} ${cy}A${rx} ${ry} 0 1 1 ${-rx} ${cy}Z`,
      open: `M${-rx} ${cy}A${rx} ${ry} 0 1 1 ${rx} ${cy}A${rx} ${ry} 0 1 1 ${-rx} ${cy}Z`,
    }
  }
  const bow = `M${-w} ${c}C${-w * 0.86} ${d * 1.05} ${-w * 0.3} ${d * 1.4} 0 0C${w * 0.3} ${d * 1.4} ${w * 0.86} ${d * 1.05} ${w} ${c}`
  const l = w * 0.62,
    y = d * 0.78,
    depth = 12 + o * 74
  return {
    bow,
    open:
      o < 0.06
        ? ''
        : `M${-l} ${y}C${-l * 0.5} ${d * 1.15} ${-l * 0.2} ${d * 0.7} 0 ${d * 0.25}C${l * 0.2} ${d * 0.7} ${l * 0.5} ${d * 1.15} ${l} ${y}C${l * 0.95} ${y + depth} ${-l * 0.95} ${y + depth} ${-l} ${y}Z`,
  }
}
let toonId = 0
export const startToon = (stage, rig) => {
  const id = toonId++,
    canvas = document.createElement('canvas'),
    ns = 'http://www.w3.org/2000/svg',
    over = document.createElementNS(ns, 'svg')
  over.setAttribute('class', 'over')
  stage.append(canvas, over)
  let gl = null
  const C = { dark: '#1D0D07', line: '#2B130B', shine: '#FFFDF8' }
  over.innerHTML =
    rig.eyes
      .map(
        (e, i) =>
          `<g class="e" data-i="${i}"><g class="ball"><circle r="37" fill="${C.dark}"/><circle r="32" fill="#6E3C1D"/><path d="M-28 8A29 29 0 0 0 28 8A33 33 0 0 1 -28 8Z" fill="#A9652F"/><g class="pupil2"><circle r="23" fill="${C.dark}"/><circle cx="-9" cy="-10" r="10.5" fill="${C.shine}"/><circle cx="9" cy="10" r="4.5" fill="${C.shine}" opacity=".9"/></g></g><path class="shut" fill="none" stroke="#F3DCC0" stroke-width="7" stroke-linecap="round"/></g>`,
      )
      .join('') +
    `<g class="mouth"><clipPath id="m${id}"><path class="open"/></clipPath><path class="open" fill="#4A1512"/><g clip-path="url(#m${id})"><ellipse class="tongue" rx="44" ry="30" fill="#E58A7B"/></g><path class="stem" d="M0 -26V0" fill="none" stroke="${C.line}" stroke-width="9.5" stroke-linecap="round"/><path class="bow" fill="none" stroke="${C.line}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    (rig.extra ?? '') +
    '<polygon class="him" fill="none"/>'
  // his outline, on top of all that is drawn and never seen: the browser decides with it whether the pointer is on him
  const him = over.lastChild,
    outline = rig.him.split(',').map((p) => p.split(' ').map(Number))
  const eyes = [...over.querySelectorAll('.e')],
    mouth = over.querySelector('.mouth'),
    s = {
      x: 0,
      y: 0,
      ex: 0,
      ey: 0,
      tilt: 0,
      breath: 0,
      open: 1,
      happy: 0,
      sway: [0, 0, 0],
      mouth: [...MOUTHS.calm],
      light: [0, 0, 0, 1, 1, 1],
    }
  let stopped = false,
    box = [0, 0, 1, 1],
    view = [0, 0, 1, 1],
    quality = 1,
    u = null,
    tint = DAY
  // every painted part of the face with its day colour; what is on the computer screen (.fixed) has pictures in it and keeps the CSS filter
  const paints = ['fill', 'stroke'].flatMap((name) =>
    [...over.querySelectorAll(`[${name}^="#"]:not(.fixed *)`)].map((el) => [
      el,
      name,
      el.getAttribute(name),
    ]),
  )
  // without a graphics card the browser fakes one on the processor, and every drawing blocks the page: there the body rests (soft). It is drawn once,
  // and again only when size, sky or light change, always at full fineness; the face sits still on it and lives.
  // the shapes stay in the list without a movement: the light needs their places
  let soft = false
  const moves = () => {
    const L = [
      [rig.head, [s.x * 15, s.y * 9 + s.breath * 2.5, s.tilt]],
      [rig.nose, [s.x * 10, s.y * 6, 0]],
    ]
    if (rig.back) L.push([rig.back, [0, -s.breath * 4.5, 0]])
    ;(rig.paws ?? []).forEach((p, i) => L.push([p.at, [s.sway[i] * p.by, 0, 0]]))
    return L.slice(0, GL_BELLS).map(([a, m]) => [a, soft ? [0, 0, 0] : m])
  }
  const bend = (x, y, moved = moves()) => {
    let dx = 0,
      dy = 0,
      r = 0
    for (const [a, m] of moved) {
      const b = bellAt(x, y, a),
        rx = x - a[0],
        ry = y - a[1]
      dx += b * (m[0] - m[2] * ry)
      dy += b * (m[1] + m[2] * rx)
      r += b * m[2]
    }
    return [x + dx, y + dy, r * 57.3]
  }
  // only the part of the stage that has something in it is drawn, and never finer than the painting itself
  const place = () => {
    const W = stage.clientWidth,
      H = stage.clientHeight
    box = rig.fit(W, H)
    const k = box[2] / rig.size[0],
      cut = (v, max) => Math.max(0, Math.min(max, v)),
      l = cut(Math.floor(box[0] - 8), W),
      r = cut(Math.ceil(box[0] + box[2] + 8), W),
      t = cut(Math.floor(box[1] - 8), H),
      b = cut(Math.ceil(box[1] + box[3] + 8), H)
    view = [l, t, Math.max(1, r - l), Math.max(1, b - t)]
    const res = Math.min(2, devicePixelRatio || 1, Math.max(1, 1.3 / k)) * (soft ? 1 : quality)
    canvas.width = Math.round(view[2] * res)
    canvas.height = Math.round(view[3] * res)
    for (const el of [canvas, over])
      Object.assign(el.style, {
        left: `${l}px`,
        top: `${t}px`,
        width: `${view[2]}px`,
        height: `${view[3]}px`,
      })
    over.setAttribute('viewBox', view.join(' '))
    gl?.viewport(0, 0, canvas.width, canvas.height)
  }
  const draw = (faceOnly) => {
    const k = box[2] / rig.size[0],
      moved = moves(),
      put = (el, x, y, scale, turn = 0) => {
        const [bx, by, r] = bend(x, y, moved)
        el.setAttribute(
          'transform',
          `translate(${(box[0] + bx * k).toFixed(2)} ${(box[1] + by * k).toFixed(2)}) rotate(${(r + turn).toFixed(2)}) scale(${(scale * k).toFixed(4)})`,
        )
      }
    eyes.forEach((g, i) => {
      const e = rig.eyes[i]
      put(g, e.at[0], e.at[1], e.r / 36, e.turn)
      const o = s.open,
        ball = g.children[0],
        shut = g.children[1]
      ball.setAttribute(
        'transform',
        `translate(${(s.ex * 15).toFixed(1)} ${(s.ey * 11).toFixed(1)}) scale(1 ${Math.max(0.06, o).toFixed(3)})`,
      )
      ball.lastChild.setAttribute(
        'transform',
        `translate(${(s.ex * 9).toFixed(1)} ${(s.ey * 8).toFixed(1)})`,
      )
      ball.style.display = o < 0.34 ? 'none' : ''
      shut.style.display = o < 0.34 ? '' : 'none'
      const h = -20 + 38 * (1 - s.happy)
      shut.setAttribute('d', `M-27 ${s.happy > 0.5 ? 9 : -3}Q0 ${h} 27 ${s.happy > 0.5 ? 9 : -3}`)
    })
    put(mouth, rig.mouth.at[0], rig.mouth.at[1], rig.mouth.scale, rig.mouth.turn)
    const p = mouthPath(s.mouth)
    mouth.querySelector('.bow').setAttribute('d', p.bow)
    mouth.querySelectorAll('.open').forEach((e) => e.setAttribute('d', p.open))
    mouth.querySelector('.tongue').setAttribute('cy', 36 + s.mouth[3] * 48)
    him.setAttribute(
      'points',
      outline
        .map(([x, y]) => {
          const [bx, by] = bend(x, y, moved)
          return `${(box[0] + bx * k).toFixed(1)} ${(box[1] + by * k).toFixed(1)}`
        })
        .join(),
    )
    over
      .querySelector('.fixed')
      ?.setAttribute('transform', `translate(${box[0]} ${box[1]}) scale(${k})`)
    if (!u || (soft && faceOnly)) return
    gl.uniform4f(u.box, box[0] - view[0], box[1] - view[1], box[2], box[3])
    gl.uniform2f(u.px, view[2], view[3])
    gl.uniform2f(u.size, ...rig.size)
    gl.uniform3f(u.sun, ...s.light.slice(0, 3))
    gl.uniform3f(u.tone, ...s.light.slice(3))
    gl.uniformMatrix3fv(u.night, false, tint)
    const at = new Float32Array(GL_BELLS * 4).fill(1),
      mv = new Float32Array(GL_BELLS * 3)
    moved.forEach(([a, m], i) => {
      at.set([a[0], a[1], a[2], a[3] ?? a[2]], i * 4)
      mv.set(m, i * 3)
    })
    gl.uniform4fv(u.at, at)
    gl.uniform3fv(u.mv, mv)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, CELLS.length, gl.UNSIGNED_SHORT, 0)
  }
  place()
  const flat = () => {
      if (stopped) return
      still(stage)
      stage.classList.add('flat')
    },
    // the graphics card has let go of the drawing: his face alone would be left
    lost = () => {
      u = null
      stage.classList.remove('ready')
      flat()
    },
    start = async (pic) => {
      if (stopped) return
      const how = { premultipliedAlpha: true, alpha: true, antialias: false }
      canvas.addEventListener('webglcontextlost', lost)
      gl = canvas.getContext('webgl', { ...how, failIfMajorPerformanceCaveat: true })
      if (!gl) {
        gl = canvas.getContext('webgl', how)
        if (!gl) return flat()
        soft = true
      }
      const card = gl.getExtension('WEBGL_debug_renderer_info')
      soft ||= /swiftshader|llvmpipe|basic render/i.test(
        gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      )
      place()
      const sh = (t, c) => {
          const x = gl.createShader(t)
          gl.shaderSource(x, c)
          gl.compileShader(x)
          return x
        },
        pr = gl.createProgram()
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, TOON_VERT))
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, TOON_FRAG))
      gl.linkProgram(pr)
      const side = gl.getExtension('KHR_parallel_shader_compile')
      while (side && !gl.getProgramParameter(pr, side.COMPLETION_STATUS_KHR) && !gl.isContextLost())
        await new Promise((r) => setTimeout(r, 25))
      if (stopped) return
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        gl = null
        return flat()
      }
      gl.useProgram(pr)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CORNERS), gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(CELLS), gl.STATIC_DRAW)
      const a = gl.getAttribLocation(pr, 'a')
      gl.enableVertexAttribArray(a)
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic)
      for (const [k, v] of [
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v)
      u = Object.fromEntries(
        ['box', 'px', 'size', 'at', 'mv', 'sun', 'tone', 'night'].map((n) => [
          n,
          gl.getUniformLocation(pr, n),
        ]),
      )
      draw()
      stage.classList.add('ready')
    }
  // the painting is unpacked beside the page's own work, and only once its scene comes near
  const load = () =>
    fetch(rig.src)
      .then((r) => {
        if (!r.ok) throw r.status
        return r.blob()
      })
      .then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply' }))
      .then(start)
      .catch(flat)
  const comes = new IntersectionObserver(
    (crossings, seen) => {
      if (crossings.some((e) => e.isIntersecting)) {
        seen.disconnect()
        load()
      }
    },
    { rootMargin: '100px' },
  )
  comes.observe(stage)
  const sized = new ResizeObserver(() => {
    place()
    draw()
  })
  for (const el of [stage, ...(rig.under ?? [])]) sized.observe(el, { box: 'border-box' })
  // takes away everything that was put on the stage, so that a scene can be started on it again
  const stop = () => {
    stopped = true
    comes.disconnect()
    sized.disconnect()
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    canvas.remove()
    over.remove()
    stage.classList.remove('ready', 'flat')
  }
  return {
    s,
    draw,
    stop,
    stage,
    him,
    rig,
    set quality(v) {
      quality = v
      if (!soft) {
        place()
        draw()
      }
    },
    set night(on) {
      tint = on ? nightly(rig.night) : DAY
      for (const [el, name, day] of paints) el.setAttribute(name, tinted(day, tint))
      draw()
    },
    point: (x, y) => {
      const [bx, by] = bend(x, y),
        k = box[2] / rig.size[0]
      return [box[0] + bx * k, box[1] + by * k, k]
    },
  }
}
// one little brain per sloth: looks around, blinks, yawns, dozes off, laughs when you tickle him
export const alive = (toon, { looksAt, sleeps = true, mood = 'calm' }) => {
  const s = toon.s,
    b = { blink: 2500, laugh: -1e9, yawn: -1e9, slept: false, since: performance.now(), sleep: 0 }
  toon.him.addEventListener('click', () => {
    b.laugh = performance.now()
    b.since = b.laugh
    b.slept = false
  })
  return (now, dt, rest) => {
    const T = now / 1000,
      ease = (t) => 1 - Math.exp(-dt / t),
      quiet = Math.min(rest, now - b.since),
      laughing = now - b.laugh < 1700
    if (quiet < 300) b.slept = false
    if (sleeps && quiet > 7000 && quiet < 9600 && now - b.yawn > quiet) b.yawn = now // once in every rest
    const yawning = now - b.yawn < 2300
    if (sleeps && quiet > 9600) b.slept = true
    b.sleep += ((b.slept ? 1 : 0) - b.sleep) * ease(b.slept ? 0.8 : 0.25)
    if (now > b.blink + 240) b.blink = now + 2200 + Math.random() * 3800
    const [tx, ty] = b.slept ? [0, 0.8] : yawning ? [0, -0.5] : looksAt(now),
      blink = now > b.blink ? Math.sin(Math.min(1, (now - b.blink) / 240) * Math.PI) : 0
    const len = Math.max(1, Math.hypot(tx, ty)),
      ex = tx / len,
      ey = ty / len
    s.ex += (Math.max(-1, Math.min(1, ex * 1.5)) - s.ex) * ease(0.09)
    s.ey += (Math.max(-1, Math.min(1, ey * 1.4)) - s.ey) * ease(0.09)
    s.x += (tx - s.x) * ease(0.55)
    s.y += (ty - s.y) * ease(0.55)
    s.breath = Math.sin(T * (b.slept ? 1.2 : 1.9))
    s.tilt +=
      ((laughing ? Math.sin(T * 13) * 0.035 : 0) + (b.slept ? 0.05 : s.x * 0.03) - s.tilt) *
      ease(0.12)
    s.sway = [Math.sin(T * 0.9), Math.sin(T * 0.8 + 1.4), Math.sin(T * 1.05 + 3)].map(
      (v) => v * (laughing ? 2.4 : 1),
    )
    s.happy = laughing ? 1 : 0
    const shut = Math.max(b.sleep, blink, yawning ? 0.92 : 0, laughing ? 1 : 0)
    s.open += (1 - shut - s.open) * ease(0.045)
    const aim = laughing
      ? mix2(MOUTHS.laugh, MOUTHS.smile, 0.25 + 0.25 * Math.sin(T * 16))
      : yawning
        ? mix2(
            MOUTHS.sleep,
            MOUTHS.yawn,
            Math.sin(Math.min(1, (now - b.yawn) / 2300) * Math.PI) ** 0.7,
          )
        : b.slept
          ? mix2(MOUTHS.sleep, MOUTHS.snore, Math.max(0, s.breath))
          : MOUTHS[mood]
    s.mouth = mix2(s.mouth, aim, ease(laughing ? 0.05 : 0.13))
    toon.draw(true)
    return b.slept
  }
}
