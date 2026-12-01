import { type ReactNode, useEffect, useId, useRef, useState } from "react"
import {
  animate,
  motion,
  MotionConfig,
  type MotionStyle,
  type MotionValue,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react"
import { MapPin, Star, Check, TrendingUp } from "lucide-react"

/**
 * One master cycle drives everything: car enters -> wash -> exits.
 * Every keyframe `times` array is a fraction of D, so all layers stay in sync.
 *
 *   0.00 - 0.25  car drives in
 *   0.25 - 0.75  wash (spray, foam, brushes close in, dirt fades)
 *   0.62 - 0.80  shine sweep + sparkles
 *   0.75 - 1.00  car drives out
 */
const D = 10
const REPEAT = { repeat: Infinity }
const GATE_T = [0, 0.25, 0.3, 0.72, 0.77, 1]
const GATE_V = [0, 0, 1, 1, 0, 0]
const MOVE_T = [0, 0.25, 0.75, 1]
const centered: MotionStyle = { transformBox: "fill-box", transformOrigin: "center" }

const STEPS = ["Booked", "Checked in", "Washing", "Ready"]
const glass =
  "rounded-2xl border border-border bg-card/75 backdrop-blur-md shadow-xl shadow-primary/10"

/* ---------- Layers ---------- */

function Layer({
  depth,
  mx,
  my,
  bob = 8,
  delay = 0,
  className = "",
  children,
}: {
  depth: number
  mx: MotionValue<number>
  my: MotionValue<number>
  bob?: number
  delay?: number
  className?: string
  children: ReactNode
}) {
  const x = useTransform(mx, (v) => v * depth)
  const y = useTransform(my, (v) => v * depth)
  return (
    <motion.div style={{ x, y }} className={`absolute ${className}`}>
      <motion.div
        animate={{ y: [0, -bob, 0] }}
        transition={{ duration: 5 + delay, ease: "easeInOut", delay, ...REPEAT }}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

function Brush({ x, dir, uid }: { x: number; dir: number; uid: string }) {
  const id = `${uid}-brush-${x}`
  return (
    <motion.g
      animate={{ x: [0, 0, dir * 10, dir * 10, 0, 0] }}
      transition={{ duration: D, times: GATE_T, ease: "easeInOut", ...REPEAT }}
    >
      <clipPath id={id}>
        <rect x={x} y="160" width="38" height="130" rx="18" />
      </clipPath>
      <rect
        x={x}
        y="160"
        width="38"
        height="130"
        rx="18"
        className="fill-primary/20 stroke-primary"
        strokeWidth="2"
      />
      <g clipPath={`url(#${id})`}>
        {/* periodic stripes shifting by one pitch = seamless rolling bristles */}
        <motion.g
          animate={{ y: [0, 17] }}
          transition={{ duration: 0.55, ease: "linear", ...REPEAT }}
        >
          {Array.from({ length: 10 }).map((_, i) => (
            <path
              key={i}
              d={`M${x + 3} ${141 + i * 17} Q${x + 19} ${132 + i * 17} ${x + 35} ${141 + i * 17}`}
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              className="text-primary"
            />
          ))}
        </motion.g>
      </g>
    </motion.g>
  )
}

// Wheel circumference in bay SVG units: 2 * pi * (49 * 0.47) = 144.70
const WHEEL_CIRCUMFERENCE_BAY = 2 * Math.PI * 49 * 0.47

function M5Wheel({
  cx,
  cy,
  uid,
  rotate,
}: {
  cx: number
  cy: number
  uid: string
  rotate: MotionValue<number>
}) {
  const spokeId = `${uid}-spoke-${cx}`
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <motion.g style={{ rotate, transformOrigin: "0px 0px" }}>
        <circle r="49" fill="#111827" />
        <circle r="37" fill="#0f172a" />
        <circle r="29" fill="#64748b" />
        <circle r="35" fill="none" stroke="#cbd5e1" strokeWidth="3.5" />
        <g fill="#cbd5e1">
          <path
            id={spokeId}
            d="M -2.5,-11 L -6.5,-33 L -3,-33.5 L -0.6,-11.5 Z M 0.6,-11.5 L 3,-33.5 L 6.5,-33 L 2.5,-11 Z"
          />
          <use href={`#${spokeId}`} transform="rotate(72)" />
          <use href={`#${spokeId}`} transform="rotate(144)" />
          <use href={`#${spokeId}`} transform="rotate(216)" />
          <use href={`#${spokeId}`} transform="rotate(288)" />
        </g>
        <circle r="10.5" fill="#1e293b" />
        <circle r="6.5" fill="#ffffff" />
        <path
          d="M 0 0 L 0 -5.5 A 5.5 5.5 0 0 1 5.5 0 Z M 0 0 L 0 5.5 A 5.5 5.5 0 0 1 -5.5 0 Z"
          className="fill-primary"
        />
      </motion.g>
      <path
        d="M 4 -28 A 28 28 0 0 1 26 -9 L 19 -5 A 20 20 0 0 0 5 -20 Z"
        className="fill-destructive"
      />
    </g>
  )
}

function Sparkle({ x, y, i }: { x: number; y: number; i: number }) {
  const s = 0.66 + i * 0.03
  return (
    <motion.path
      d="M0 -10 Q0 0 10 0 Q0 0 0 10 Q0 0 -10 0 Q0 0 0 -10Z"
      transform={`translate(${x} ${y})`}
      style={centered}
      className="fill-foreground"
      animate={{ scale: [0, 0, 1.2, 0, 0], opacity: [0, 0, 1, 0, 0], rotate: [0, 0, 45, 90, 90] }}
      transition={{ duration: D, times: [0, s, s + 0.04, s + 0.08, 1], ease: "easeOut", ...REPEAT }}
    />
  )
}

/* ---------- Scene ---------- */

function Scene({ uid }: { uid: string }) {
  const body = `${uid}-body`
  const shine = `${uid}-shine`
  const BODY_PATH =
    "M 80 251 L 152 254 A 57 57 0 1 1 256 254 L 562 254 A 57 57 0 1 1 666 254 L 736 251 C 745 249 749 242 750 228 L 748 182 C 746 174 741 170 732 167 Q 685 153 566 134 C 538 110 490 82 435 76 C 385 72 315 73 268 88 C 228 101 196 125 166 138 L 92 140 Q 82 140 78 148 C 72 162 70 185 70 212 C 70 228 73 240 80 251 Z"

  // Drive car position and wheel rotation from a single MotionValue so tires
  // roll 1:1 while moving and stay locked while stationary in the bay.
  const carX = useMotionValue(500)
  const carOpacity = useTransform(carX, [500, 440, -960, -1050], [0, 1, 1, 0])
  const wheelRotate = useTransform(carX, (x) => ((500 - x) / WHEEL_CIRCUMFERENCE_BAY) * 360)

  useEffect(() => {
    const controls = animate(carX, [500, 0, 0, -1050], {
      duration: D,
      times: MOVE_T,
      ease: ["easeOut", "linear", "easeIn"],
      repeat: Infinity,
    })
    return () => controls.stop()
  }, [carX])

  return (
    <svg
      viewBox="0 0 560 460"
      className="relative h-full w-full overflow-visible"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={body}>
          <path d={BODY_PATH} />
        </clipPath>
        <linearGradient id={shine} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="white" stopOpacity="0" />
          <stop offset="0.5" stopColor="white" stopOpacity="0.7" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Discovery radar: pulses outward from the bay */}
      {[0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx="280"
          cy="230"
          r="80"
          style={centered}
          className="stroke-primary/40"
          strokeWidth="1.5"
          animate={{ scale: [0.6, 2.9], opacity: [0.6, 0] }}
          transition={{ duration: 6, delay: i * 2, ease: "easeOut", ...REPEAT }}
        />
      ))}

      {/* Orbit rings */}
      <motion.g
        style={centered}
        animate={{ rotate: 360 }}
        transition={{ duration: 70, ease: "linear", ...REPEAT }}
      >
        <circle
          cx="280"
          cy="230"
          r="215"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="3 11"
          strokeLinecap="round"
          className="text-primary/40"
        />
        <circle cx="495" cy="230" r="5" className="fill-primary" />
        <circle cx="65" cy="230" r="3.5" className="fill-primary/60" />
      </motion.g>
      <motion.g
        style={centered}
        animate={{ rotate: -360 }}
        transition={{ duration: 110, ease: "linear", ...REPEAT }}
      >
        <circle
          cx="280"
          cy="230"
          r="255"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 14"
          strokeLinecap="round"
          className="text-muted-foreground/40"
        />
        <circle cx="280" cy="-25" r="4" className="fill-primary/70" />
      </motion.g>

      {/* Bay structure */}
      <path
        d="M105 345 V105 Q105 55 155 55 H405 Q455 55 455 105 V345"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        className="text-border"
      />
      <path
        d="M125 345 V108 Q125 75 158 75 H402 Q435 75 435 108 V345"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="5 9"
        className="text-muted-foreground/30"
      />

      {/* Gantry with scanner light */}
      <rect
        x="170"
        y="85"
        width="220"
        height="35"
        rx="12"
        className="fill-primary/15 stroke-primary/50"
        strokeWidth="2"
      />
      <clipPath id={`${uid}-gantry`}>
        <rect x="190" y="94" width="180" height="10" rx="5" />
      </clipPath>
      <rect x="190" y="94" width="180" height="10" rx="5" className="fill-primary/25" />
      <g clipPath={`url(#${uid}-gantry)`}>
        <motion.rect
          y="94"
          width="50"
          height="10"
          rx="5"
          className="fill-primary"
          animate={{ x: [180, 340] }}
          transition={{ duration: 1.6, ease: "easeInOut", repeatType: "reverse", ...REPEAT }}
        />
      </g>

      <Brush x={116} dir={1} uid={uid} />
      <Brush x={406} dir={-1} uid={uid} />

      {/* Spray (only while washing) */}
      <motion.g
        initial={{ opacity: 0 }}
        animate={{ opacity: GATE_V }}
        transition={{ duration: D, times: GATE_T, ease: "linear", ...REPEAT }}
      >
        {[195, 225, 255, 285, 315, 345, 375].map((x, i) => (
          <motion.path
            key={x}
            d={`M${x} 125 L${x + (i - 3) * 6} 215`}
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="8 14"
            className="text-primary"
            animate={{ strokeDashoffset: [0, -22] }}
            transition={{ duration: 0.45, delay: i * 0.05, ease: "linear", ...REPEAT }}
          />
        ))}
      </motion.g>

      {/* Ground shadow */}
      <ellipse cx="280" cy="357" rx="170" ry="15" className="fill-foreground/10" />

      {/* Car (BMW M5 side profile, driving right to left across full screen) */}
      <motion.g style={{ x: carX, opacity: carOpacity }}>
        <g transform="translate(473 221) scale(-0.47 0.47)">
          {/* Wheel wells */}
          <circle cx="204" cy="230" r="57" fill="#0f172a" />
          <circle cx="614" cy="230" r="57" fill="#0f172a" />

          {/* Exhaust tips */}
          <rect x="65" y="241" width="16" height="7" rx="3" fill="#cbd5e1" />
          <rect x="67" y="249" width="15" height="6" rx="2.5" fill="#94a3b8" />

          {/* Main body painted with active accent color */}
          <path d={BODY_PATH} className="fill-primary" />

          {/* Mud / dirt that gets washed off */}
          <motion.g
            clipPath={`url(#${body})`}
            animate={{ opacity: [1, 1, 0, 0] }}
            transition={{ duration: D, times: [0, 0.3, 0.65, 1], ease: "linear", ...REPEAT }}
          >
            <g fill="#78492a" fillOpacity="0.7">
              <ellipse cx="145" cy="214" rx="48" ry="18" />
              <ellipse cx="320" cy="224" rx="58" ry="17" />
              <ellipse cx="470" cy="218" rx="64" ry="18" />
              <ellipse cx="695" cy="208" rx="36" ry="14" />
              <ellipse cx="385" cy="118" rx="36" ry="12" />
            </g>
            <g fill="#9a633b" fillOpacity="0.6">
              <ellipse cx="285" cy="236" rx="34" ry="10" />
              <ellipse cx="430" cy="232" rx="40" ry="11" />
              <ellipse cx="540" cy="228" rx="28" ry="10" />
              <circle cx="170" cy="192" r="8" />
              <circle cx="515" cy="196" r="7" />
              <circle cx="675" cy="192" r="6" />
            </g>
          </motion.g>

          {/* Trim & aero skirts */}
          <path
            fill="#0f172a"
            d="M 272 86 C 316 73 385 72 435 76 L 428 80 C 382 76 318 77 278 89 Z"
          />
          <path fill="#0f172a" d="M 96 140 Q 86 139 81 146 L 87 148 Q 92 143 104 143 Z" />
          <path fill="#0f172a" d="M 294 76 Q 300 68 314 69 L 318 74 Z" />
          <path
            fill="#0f172a"
            d="M 262 246 L 556 246 L 556 254 L 262 254 Z M 74 236 L 152 245 L 152 254 L 80 251 Z M 666 246 L 747 240 L 742 251 L 666 254 Z"
          />

          {/* Side windows & pillars */}
          <path
            fill="#0f172a"
            stroke="#1e293b"
            strokeWidth="3.5"
            strokeLinejoin="round"
            d="M 184 134 L 552 133 C 526 108 484 88 434 83 C 386 79 318 80 272 94 C 238 106 208 122 184 134 Z"
          />
          <path
            className="fill-primary"
            d="M 178 136 L 204 136 C 194 136 190 128 196 120 C 188 125 182 131 178 136 Z"
          />
          <path
            fill="#1e293b"
            d="M 384 80 L 400 80 L 402 134 L 386 134 Z M 264 98 L 270 134"
            stroke="#1e293b"
            strokeWidth="2.5"
          />

          {/* Panel lines & door handles */}
          <g fill="none" stroke="#0f172a" strokeLinecap="round">
            <path
              strokeWidth="1.3"
              opacity="0.45"
              d="M 105 162 L 542 158 L 714 170 M 268 214 Q 410 208 544 198"
            />
            <path
              strokeWidth="1.5"
              d="M 552 138 C 544 172 542 204 544 244 M 393 134 L 389 246 M 268 134 C 264 172 264 206 266 244"
            />
          </g>
          <rect
            x="452"
            y="151"
            width="28"
            height="5"
            rx="2.5"
            className="fill-primary"
            stroke="#0f172a"
            strokeWidth="1"
          />
          <rect
            x="322"
            y="151"
            width="28"
            height="5"
            rx="2.5"
            className="fill-primary"
            stroke="#0f172a"
            strokeWidth="1"
          />

          {/* Side mirror */}
          <path fill="#0f172a" d="M 538 142 L 530 134 L 538 134 L 545 142 Z" />
          <path
            className="fill-primary"
            stroke="#0f172a"
            strokeWidth="1.4"
            d="M 546 138 L 532 128 Q 514 121 498 126 Q 493 132 500 138 Q 518 142 546 142 Z"
          />

          {/* M side gill */}
          <path fill="#0f172a" d="M 518 169 L 541 167 L 538 195 L 514 191 Z" />
          <path stroke="#38bdf8" strokeWidth="2" d="M 520 176 L 540 174" />
          <path className="stroke-primary" strokeWidth="2" d="M 519 182 L 539 180" />
          <path stroke="#ef4444" strokeWidth="2" d="M 518 188 L 538 186" />

          {/* Headlight & grilles */}
          <path
            fill="#0f172a"
            stroke="#334155"
            strokeWidth="1.2"
            d="M 672 155 L 732 164 Q 742 166 742 173 L 740 178 L 684 169 Q 670 167 672 155 Z"
          />
          <path
            fill="none"
            stroke="#fef08a"
            strokeWidth="2.2"
            strokeLinecap="round"
            d="M 678 161 L 686 166 L 702 167 M 706 164 L 714 169 L 734 171"
          />
          <rect x="668" y="182" width="12" height="3.5" rx="1.5" fill="#f59e0b" />
          <path
            fill="#0f172a"
            stroke="#cbd5e1"
            strokeWidth="1.4"
            d="M 738 180 L 749 184 L 750 211 L 740 209 Z"
          />
          <path
            fill="#0f172a"
            d="M 722 218 L 749 222 L 748 238 L 716 235 Z M 668 218 L 702 222 L 700 235 L 668 232 Z"
          />

          {/* Taillight & rear reflector */}
          <path
            fill="#ef4444"
            stroke="#7f1d1d"
            strokeWidth="1.2"
            d="M 71 157 C 89 155 109 156 115 162 L 110 171 L 98 171 L 97 177 L 71 177 Z"
          />
          <path stroke="#fecaca" strokeWidth="2" strokeLinecap="round" d="M 74 164 L 107 163" />
          <rect x="74" y="218" width="18" height="3.5" rx="1.5" fill="#ef4444" />

          {/* Shine sweep */}
          <g clipPath={`url(#${body})`}>
            <motion.rect
              y="60"
              width="95"
              height="240"
              fill={`url(#${shine})`}
              style={{ skewX: -20 }}
              animate={{ x: [-40, -40, 820, 820] }}
              transition={{ duration: D, times: [0, 0.62, 0.8, 1], ease: "easeInOut", ...REPEAT }}
            />
          </g>

          {/* Animated M5 wheels */}
          <M5Wheel cx={204} cy={230} uid={uid} rotate={wheelRotate} />
          <M5Wheel cx={614} cy={230} uid={uid} rotate={wheelRotate} />
        </g>

        <Sparkle x={235} y={260} i={0} />
        <Sparkle x={410} y={295} i={1} />
        <Sparkle x={145} y={308} i={2} />
        <Sparkle x={320} y={252} i={3} />
      </motion.g>

      {/* Foam */}
      <motion.g
        initial={{ opacity: 0 }}
        animate={{ opacity: GATE_V }}
        transition={{ duration: D, times: GATE_T, ease: "linear", ...REPEAT }}
      >
        {Array.from({ length: 16 }).map((_, i) => (
          <motion.circle
            key={i}
            cx={140 + ((i * 53) % 300)}
            cy={215 + ((i * 37) % 100)}
            r={4 + (i % 3) * 2.5}
            style={centered}
            className="fill-primary/10 stroke-primary/60"
            strokeWidth="1.5"
            animate={{ y: [0, -38], scale: [0.3, 1, 1.1], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.5 + (i % 4) * 0.3,
              delay: (i * 0.23) % 1.6,
              ease: "easeOut",
              ...REPEAT,
            }}
          />
        ))}
      </motion.g>

      {/* Ambient soap bubbles */}
      {[
        [80, 180, 9],
        [465, 190, 12],
        [75, 270, 6],
        [480, 285, 7],
        [175, 145, 5],
        [385, 145, 6],
        [105, 125, 5],
        [450, 120, 6],
      ].map(([x, y, r], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          className="fill-primary/10 stroke-primary/50"
          strokeWidth="1.5"
          animate={{ y: [0, -16 - (i % 3) * 5, 0], x: [0, i % 2 ? 4 : -4, 0] }}
          transition={{ duration: 4 + (i % 4), delay: i * 0.4, ease: "easeInOut", ...REPEAT }}
        />
      ))}

      {/* Ground */}
      <path
        d="M65 360 H495"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        className="text-border"
      />
      <path
        d="M100 370 H460"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="4 8"
        className="text-muted-foreground/30"
      />
    </svg>
  )
}

/* ---------- Floating UI cards ---------- */

function StationCard() {
  return (
    <div className={`${glass} w-[220px] p-3`}>
      <div className="flex items-center gap-3">
        <div className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <MapPin className="size-5" />
          <span className="absolute -right-0.5 -top-0.5 size-2.5">
            <motion.span
              className="absolute inset-0 rounded-full bg-primary"
              animate={{ scale: [1, 2.6], opacity: [0.7, 0] }}
              transition={{ duration: 1.8, ease: "easeOut", ...REPEAT }}
            />
            <span className="absolute inset-0 rounded-full bg-primary" />
          </span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">Aqua Prime Wash</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="size-3 fill-primary text-primary" /> 4.9 · 0.8 km away
          </p>
        </div>
      </div>
      <div className="mt-3 flex gap-1.5 text-xs">
        <span className="rounded-md bg-primary/15 px-2 py-1 font-medium text-primary">
          Full wash ₹399
        </span>
        <span className="rounded-md bg-muted px-2 py-1 text-muted-foreground">Open now</span>
      </div>
    </div>
  )
}

function BookingCard() {
  // Derive step inside BookingCard so Scene never re-renders during the loop.
  const [step, setStep] = useState(0)
  const stepRef = useRef(0)
  useAnimationFrame((t) => {
    const p = ((t / 1000) % D) / D
    const s = p < 0.1 ? 0 : p < 0.25 ? 1 : p < 0.75 ? 2 : 3
    if (s !== stepRef.current) {
      stepRef.current = s
      setStep(s)
    }
  })

  return (
    <div className={`${glass} w-[230px] p-4`}>
      <div className="flex items-center justify-between text-xs">
        <p className="font-medium text-muted-foreground">Booking WQ-2041</p>
        <p className="font-semibold text-primary">10:30 AM</p>
      </div>
      <ol className="mt-3 space-y-2.5">
        {STEPS.map((label, i) => {
          const done = i < step || step === 3
          const active = i === step && step !== 3
          return (
            <li key={label} className="flex items-center gap-2.5 text-sm">
              <span
                className={`relative grid size-5 place-items-center rounded-full transition-colors duration-300 ${
                  done || active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {done ? (
                  <Check className="size-3" strokeWidth={3} />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
                {active && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-primary"
                    animate={{ scale: [1, 1.9], opacity: [0.5, 0] }}
                    transition={{ duration: 1.2, ease: "easeOut", ...REPEAT }}
                  />
                )}
              </span>
              <span className={done || active ? "text-foreground" : "text-muted-foreground"}>
                {label}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full origin-left rounded-full bg-primary"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: [0, 0, 1, 1] }}
          transition={{ duration: D, times: MOVE_T, ease: "linear", ...REPEAT }}
        />
      </div>
    </div>
  )
}

function QueueCard() {
  // 12 slots: taken / free / yours
  const slots = [1, 1, 1, 0, 1, 2, 0, 0, 1, 0, 0, 0]
  return (
    <div className={`${glass} w-[210px] p-3`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">Today's slots</p>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <motion.span
            className="size-1.5 rounded-full bg-primary"
            animate={{ opacity: [1, 0.25, 1] }}
            transition={{ duration: 1.4, ...REPEAT }}
          />
          Live
        </span>
      </div>
      <div className="mt-2.5 grid grid-cols-6 gap-1.5">
        {slots.map((s, i) =>
          s === 2 ? (
            <motion.span
              key={i}
              className="h-6 rounded-md bg-primary"
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 2, ...REPEAT }}
            />
          ) : (
            <span
              key={i}
              className={`h-6 rounded-md ${s ? "bg-muted" : "border border-border bg-primary/10"}`}
            />
          )
        )}
      </div>
      <p className="mt-2.5 text-xs text-muted-foreground">2 ahead · about 6 min wait</p>
    </div>
  )
}

function DashboardCard() {
  const bars = [
    [30, 55, 30],
    [45, 70, 45],
    [60, 40, 60],
    [35, 80, 35],
    [70, 50, 70],
    [50, 90, 50],
    [65, 45, 65],
  ]
  return (
    <div className={`${glass} w-[200px] p-3`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Station dashboard</p>
          <p className="text-lg font-semibold leading-tight text-foreground">24 bookings</p>
        </div>
        <span className="grid size-8 place-items-center rounded-lg bg-primary/15 text-primary">
          <TrendingUp className="size-4" />
        </span>
      </div>
      <div className="mt-3 flex h-12 items-end gap-1.5">
        {bars.map((frames, i) => (
          <motion.span
            key={i}
            className="w-full rounded-sm bg-primary/70"
            animate={{ height: frames.map((f) => `${f}%`) }}
            transition={{ duration: 4 + (i % 3), delay: i * 0.25, ease: "easeInOut", ...REPEAT }}
          />
        ))}
      </div>
    </div>
  )
}

/* ---------- Root ---------- */

export default function HeroAnimated() {
  const uid = useId().replace(/:/g, "")
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : false
  )

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)")
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  // Pointer parallax (desktop fine-pointer only)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 20 })
  const my = useSpring(rawY, { stiffness: 60, damping: 20 })

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2)
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [rawX, rawY])

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative mx-auto aspect-[1.2/1] w-full max-w-[720px]" aria-hidden="true">
        {/* Static ambient glow (avoids per-frame 90px blur compositing) */}
        <div className="absolute inset-[8%] rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        {/* Scene */}
        <Layer depth={10} mx={mx} my={my} bob={0} className="inset-x-[4%] inset-y-[2%]">
          <div className="aspect-[1.2/1] w-full">
            <Scene uid={uid} />
          </div>
        </Layer>

        {/* Cards (mounted only on md+ viewports) */}
        {isDesktop && (
          <>
            <Layer depth={26} mx={mx} my={my} bob={8} className="left-0 top-[6%]">
              <StationCard />
            </Layer>
            <Layer depth={32} mx={mx} my={my} bob={10} delay={1} className="right-0 top-[12%]">
              <BookingCard />
            </Layer>
            <Layer depth={22} mx={mx} my={my} bob={9} delay={2} className="bottom-[4%] left-[2%]">
              <QueueCard />
            </Layer>
            <Layer
              depth={28}
              mx={mx}
              my={my}
              bob={7}
              delay={0.5}
              className="bottom-[8%] right-[2%]"
            >
              <DashboardCard />
            </Layer>
          </>
        )}
      </div>
    </MotionConfig>
  )
}
