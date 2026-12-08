'use client'

/**
 * PicturaCAPTCHA (SmartCaptcha) — Original clean Pictura verification widget.
 * Always launches live interactive human challenges (never silently bypasses),
 * supports 9 randomized challenge types, challenge refresh, keyboard accessibility,
 * 5-minute token expiry, and server-verifiable tokens (steps >= 1).
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check,
  Loader2,
  AlertCircle,
  Fingerprint,
  RefreshCw,
  RotateCcw,
  Car,
  Bike,
  Plane,
  Train,
  Ship,
  Bus,
  Dog,
  Cat,
  Bird,
  Fish,
  Rabbit,
  Apple,
  Pizza,
  Cake,
  Croissant,
  Cherry,
  Flower2,
  Mountain,
  Sun,
  Cloud,
  Trees,
  Home,
  Store,
  Warehouse,
  Church,
  Building2,
  Laptop,
  Tablet,
  Monitor,
  Headphones,
  Smartphone,
  Watch,
  Umbrella,
  BookOpen,
} from 'lucide-react'
import { PicturaIcon } from '@/components/pictura/pictura-logo'
import {
  generateUniqueNumericOptions,
  encodeCaptchaToken,
  isImageSelectionCorrect,
} from '@/lib/captcha-utils'

type ChallengeType =
  | 'math'
  | 'pattern'
  | 'word'
  | 'image'
  | 'typing'
  | 'slider'
  | 'biometric'
  | 'sequence'
  | 'puzzle'

const CHALLENGE_LABELS: Record<ChallengeType, string> = {
  math: 'Quick Math',
  pattern: 'Number Pattern',
  word: 'Word Unscramble',
  image: 'Icon Match',
  typing: 'Character Check',
  slider: 'Precision Slider',
  biometric: 'Human Hold',
  sequence: 'Next in Order',
  puzzle: 'Number Order',
}

interface ImageItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  isTarget: boolean
}

interface Challenge {
  type: ChallengeType
  question: string
  answer: string
  options?: string[]
  images?: ImageItem[]
  targetCount?: number
  distortedText?: string
  sliderTarget?: number
  puzzlePieces?: number[]
}

const IMAGE_CATEGORIES = [
  {
    target: 'vehicles',
    question: 'Select all vehicles',
    items: [
      { id: '1', label: 'Car', icon: Car, isTarget: true },
      { id: '2', label: 'Dog', icon: Dog, isTarget: false },
      { id: '3', label: 'Bike', icon: Bike, isTarget: true },
      { id: '4', label: 'Flower', icon: Flower2, isTarget: false },
      { id: '5', label: 'Bus', icon: Bus, isTarget: true },
      { id: '6', label: 'Book', icon: BookOpen, isTarget: false },
      { id: '7', label: 'Plane', icon: Plane, isTarget: true },
      { id: '8', label: 'Apple', icon: Apple, isTarget: false },
      { id: '9', label: 'House', icon: Home, isTarget: false },
    ],
  },
  {
    target: 'animals',
    question: 'Select all animals',
    items: [
      { id: '1', label: 'Dog', icon: Dog, isTarget: true },
      { id: '2', label: 'Car', icon: Car, isTarget: false },
      { id: '3', label: 'Cat', icon: Cat, isTarget: true },
      { id: '4', label: 'Laptop', icon: Laptop, isTarget: false },
      { id: '5', label: 'Bird', icon: Bird, isTarget: true },
      { id: '6', label: 'House', icon: Home, isTarget: false },
      { id: '7', label: 'Fish', icon: Fish, isTarget: true },
      { id: '8', label: 'Watch', icon: Watch, isTarget: false },
      { id: '9', label: 'Rabbit', icon: Rabbit, isTarget: true },
    ],
  },
  {
    target: 'food',
    question: 'Select all food items',
    items: [
      { id: '1', label: 'Pizza', icon: Pizza, isTarget: true },
      { id: '2', label: 'Train', icon: Train, isTarget: false },
      { id: '3', label: 'Croissant', icon: Croissant, isTarget: true },
      { id: '4', label: 'Laptop', icon: Laptop, isTarget: false },
      { id: '5', label: 'Apple', icon: Apple, isTarget: true },
      { id: '6', label: 'Umbrella', icon: Umbrella, isTarget: false },
      { id: '7', label: 'Cake', icon: Cake, isTarget: true },
      { id: '8', label: 'Dog', icon: Dog, isTarget: false },
      { id: '9', label: 'Cherry', icon: Cherry, isTarget: true },
    ],
  },
  {
    target: 'nature',
    question: 'Select all nature icons',
    items: [
      { id: '1', label: 'Flower', icon: Flower2, isTarget: true },
      { id: '2', label: 'Car', icon: Car, isTarget: false },
      { id: '3', label: 'Trees', icon: Trees, isTarget: true },
      { id: '4', label: 'Laptop', icon: Laptop, isTarget: false },
      { id: '5', label: 'Mountain', icon: Mountain, isTarget: true },
      { id: '6', label: 'Ship', icon: Ship, isTarget: false },
      { id: '7', label: 'Sun', icon: Sun, isTarget: true },
      { id: '8', label: 'Pizza', icon: Pizza, isTarget: false },
      { id: '9', label: 'Cloud', icon: Cloud, isTarget: true },
    ],
  },
  {
    target: 'buildings',
    question: 'Select all buildings',
    items: [
      { id: '1', label: 'House', icon: Home, isTarget: true },
      { id: '2', label: 'Dog', icon: Dog, isTarget: false },
      { id: '3', label: 'Office', icon: Building2, isTarget: true },
      { id: '4', label: 'Car', icon: Car, isTarget: false },
      { id: '5', label: 'Store', icon: Store, isTarget: true },
      { id: '6', label: 'Apple', icon: Apple, isTarget: false },
      { id: '7', label: 'Church', icon: Church, isTarget: true },
      { id: '8', label: 'Flower', icon: Flower2, isTarget: false },
      { id: '9', label: 'Warehouse', icon: Warehouse, isTarget: true },
    ],
  },
  {
    target: 'electronics',
    question: 'Select all electronics',
    items: [
      { id: '1', label: 'Laptop', icon: Laptop, isTarget: true },
      { id: '2', label: 'Dog', icon: Dog, isTarget: false },
      { id: '3', label: 'Phone', icon: Smartphone, isTarget: true },
      { id: '4', label: 'Flower', icon: Flower2, isTarget: false },
      { id: '5', label: 'Tablet', icon: Tablet, isTarget: true },
      { id: '6', label: 'Pizza', icon: Pizza, isTarget: false },
      { id: '7', label: 'Monitor', icon: Monitor, isTarget: true },
      { id: '8', label: 'House', icon: Home, isTarget: false },
      { id: '9', label: 'Headphones', icon: Headphones, isTarget: true },
    ],
  },
]

const MATH_CHALLENGES = [
  () => {
    const a = Math.floor(Math.random() * 12) + 4
    const b = Math.floor(Math.random() * 12) + 3
    return { q: `What is ${a} + ${b}?`, a: a + b }
  },
  () => {
    const a = Math.floor(Math.random() * 15) + 14
    const b = Math.floor(Math.random() * 9) + 2
    return { q: `What is ${a} - ${b}?`, a: a - b }
  },
  () => {
    const a = Math.floor(Math.random() * 7) + 2
    const b = Math.floor(Math.random() * 7) + 2
    return { q: `What is ${a} × ${b}?`, a: a * b }
  },
  () => {
    const b = Math.floor(Math.random() * 7) + 2
    const ans = Math.floor(Math.random() * 7) + 2
    return { q: `What is ${b * ans} ÷ ${b}?`, a: ans }
  },
]

const PATTERN_CHALLENGES = [
  { next: 10, q: '2, 4, 6, 8, ?' },
  { next: 9, q: '1, 3, 5, 7, ?' },
  { next: 15, q: '3, 6, 9, 12, ?' },
  { next: 25, q: '1, 4, 9, 16, ?' },
  { next: 32, q: '2, 4, 8, 16, ?' },
  { next: 8, q: '1, 1, 2, 3, 5, ?' },
  { next: 50, q: '10, 20, 30, 40, ?' },
  { next: 60, q: '100, 90, 80, 70, ?' },
]

const WORD_CHALLENGES = [
  { scrambled: 'UEBL', answer: 'BLUE' },
  { scrambled: 'ETRE', answer: 'TREE' },
  { scrambled: 'ODOG', answer: 'GOOD' },
  { scrambled: 'PLAPE', answer: 'APPLE' },
  { scrambled: 'OSUHE', answer: 'HOUSE' },
  { scrambled: 'ATWER', answer: 'WATER' },
  { scrambled: 'DOLUC', answer: 'CLOUD' },
  { scrambled: 'ENERG', answer: 'GREEN' },
]

const SEQUENCE_CHALLENGES = [
  { q: 'Monday, Tuesday, Wednesday, ?', options: ['Friday', 'Thursday', 'Sunday', 'Saturday'], answer: 'Thursday' },
  { q: 'January, February, March, ?', options: ['May', 'April', 'June', 'December'], answer: 'April' },
  { q: 'A, B, C, D, ?', options: ['F', 'E', 'G', 'Z'], answer: 'E' },
  { q: 'Spring, Summer, Fall, ?', options: ['Spring', 'Winter', 'Autumn', 'Rain'], answer: 'Winter' },
]

const CHALLENGE_POOL: ChallengeType[] = [
  'math',
  'pattern',
  'word',
  'image',
  'typing',
  'slider',
  'biometric',
  'sequence',
  'puzzle',
]

function generateChallenge(excludeType?: ChallengeType): Challenge {
  const candidates = excludeType ? CHALLENGE_POOL.filter((t) => t !== excludeType) : CHALLENGE_POOL
  const type = candidates[Math.floor(Math.random() * candidates.length)]

  switch (type) {
    case 'math': {
      const challenge = MATH_CHALLENGES[Math.floor(Math.random() * MATH_CHALLENGES.length)]()
      return {
        type,
        question: challenge.q,
        answer: String(challenge.a),
        options: generateUniqueNumericOptions(challenge.a, 4),
      }
    }
    case 'pattern': {
      const p = PATTERN_CHALLENGES[Math.floor(Math.random() * PATTERN_CHALLENGES.length)]
      return {
        type,
        question: `Next in sequence: ${p.q}`,
        answer: String(p.next),
        options: generateUniqueNumericOptions(p.next, 4),
      }
    }
    case 'word': {
      const w = WORD_CHALLENGES[Math.floor(Math.random() * WORD_CHALLENGES.length)]
      const wrongWords = WORD_CHALLENGES.filter((x) => x.answer !== w.answer)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((x) => x.answer)
      return {
        type,
        question: `Unscramble: ${w.scrambled}`,
        answer: w.answer,
        options: [w.answer, ...wrongWords].sort(() => Math.random() - 0.5),
      }
    }
    case 'sequence': {
      const s = SEQUENCE_CHALLENGES[Math.floor(Math.random() * SEQUENCE_CHALLENGES.length)]
      return {
        type,
        question: s.q,
        answer: s.answer,
        options: [...s.options].sort(() => Math.random() - 0.5),
      }
    }
    case 'image': {
      const cat = IMAGE_CATEGORIES[Math.floor(Math.random() * IMAGE_CATEGORIES.length)]
      const shuffled = [...cat.items].sort(() => Math.random() - 0.5)
      return {
        type,
        question: cat.question,
        answer: cat.target,
        images: shuffled,
        targetCount: shuffled.filter((i) => i.isTarget).length,
      }
    }
    case 'typing': {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      let text = ''
      for (let i = 0; i < 5; i++) text += chars[Math.floor(Math.random() * chars.length)]
      return { type, question: 'Type the characters below', answer: text, distortedText: text }
    }
    case 'slider': {
      const target = Math.floor(Math.random() * 60) + 20
      return { type, question: `Slide to ${target}`, answer: String(target), sliderTarget: target }
    }
    case 'puzzle': {
      const pieces = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5)
      return { type, question: 'Tap numbers in order (1 → 9)', answer: '123456789', puzzlePieces: pieces }
    }
    case 'biometric':
      return { type, question: 'Press and hold to verify', answer: 'verified' }
    default:
      return { type: 'math', question: 'What is 7 + 5?', answer: '12', options: ['10', '11', '12', '14'] }
  }
}

interface SmartCaptchaProps {
  onVerify?: (token: string) => void
  onExpire?: () => void
  onError?: (reason: string) => void
  siteKey?: string
  isCompact?: boolean
}

const TOKEN_TTL_MS = 5 * 60 * 1000

export function SmartCaptcha({
  onVerify,
  onExpire,
  onError,
  siteKey = 'demo',
  isCompact = false,
}: SmartCaptchaProps) {
  const [status, setStatus] = useState<
    'idle' | 'analyzing' | 'challenge' | 'showAnswer' | 'verifying' | 'verified' | 'expired' | 'cooldown'
  >('idle')
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [userAnswer, setUserAnswer] = useState('')
  const [selectedImages, setSelectedImages] = useState<string[]>([])
  const [sliderValue, setSliderValue] = useState(50)
  const [puzzleSequence, setPuzzleSequence] = useState<number[]>([])
  const [attempts, setAttempts] = useState(0)
  const [cooldownTime, setCooldownTime] = useState(0)

  const [currentStep, setCurrentStep] = useState(1)
  const [requiredSteps, setRequiredSteps] = useState(1)
  const [lastCorrectAnswer, setLastCorrectAnswer] = useState<string>('')

  // Biometric hold state + refs (eliminates stale closure bugs on mobile & desktop)
  const [isHolding, setIsHolding] = useState(false)
  const [holdProgress, setHoldProgress] = useState(0)
  const holdProgressRef = useRef(0)
  const holdStartRef = useRef<number>(0)
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Timers & race-condition lock
  const verifyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const analyzingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrongAnswerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const expiryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const submittingRef = useRef(false)
  const interactionsRef = useRef(0)

  useEffect(() => {
    const track = () => {
      interactionsRef.current += 1
    }
    window.addEventListener('mousemove', track, { passive: true })
    window.addEventListener('pointermove', track, { passive: true })
    window.addEventListener('touchstart', track, { passive: true })
    window.addEventListener('scroll', track, { passive: true })
    window.addEventListener('keydown', track, { passive: true })
    window.addEventListener('input', track, { passive: true })
    window.addEventListener('focusin', track, { passive: true })
    return () => {
      window.removeEventListener('mousemove', track)
      window.removeEventListener('pointermove', track)
      window.removeEventListener('touchstart', track)
      window.removeEventListener('scroll', track)
      window.removeEventListener('keydown', track)
      window.removeEventListener('input', track)
      window.removeEventListener('focusin', track)
    }
  }, [])

  const clearAllTimers = useCallback(() => {
    if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)
    if (analyzingTimeoutRef.current) clearTimeout(analyzingTimeoutRef.current)
    if (wrongAnswerTimeoutRef.current) clearTimeout(wrongAnswerTimeoutRef.current)
    if (expiryTimeoutRef.current) clearTimeout(expiryTimeoutRef.current)
    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current)
  }, [])

  useEffect(() => clearAllTimers, [clearAllTimers])

  // Cooldown timer
  useEffect(() => {
    if (cooldownTime <= 0) return
    const timer = setInterval(() => {
      setCooldownTime((t) => {
        if (t <= 1) {
          setStatus('idle')
          setAttempts(0)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownTime])

  const loadNewChallenge = useCallback((exclude?: ChallengeType) => {
    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current)
    submittingRef.current = false
    holdProgressRef.current = 0
    setIsHolding(false)
    setHoldProgress(0)
    setUserAnswer('')
    setSelectedImages([])
    setSliderValue(50)
    setPuzzleSequence([])
    setChallenge(generateChallenge(exclude))
  }, [])

  const resetWidget = useCallback(() => {
    clearAllTimers()
    submittingRef.current = false
    holdProgressRef.current = 0
    setIsHolding(false)
    setHoldProgress(0)
    setChallenge(null)
    setUserAnswer('')
    setSelectedImages([])
    setSliderValue(50)
    setPuzzleSequence([])
    setAttempts(0)
    setCooldownTime(0)
    setCurrentStep(1)
    setRequiredSteps(1)
    setStatus('idle')
  }, [clearAllTimers])

  // Always opens a real interactive challenge so users & businesses get genuine verification
  // and server-side token validation (steps >= 1) always succeeds.
  const startChallenge = useCallback(() => {
    if (status !== 'idle' && status !== 'expired') return
    setStatus('analyzing')

    if (analyzingTimeoutRef.current) clearTimeout(analyzingTimeoutRef.current)
    analyzingTimeoutRef.current = setTimeout(() => {
      setRequiredSteps(1)
      setCurrentStep(1)
      loadNewChallenge()
      setStatus('challenge')
    }, 320)
  }, [status, loadNewChallenge])

  const handleWrong = useCallback(() => {
    if (!challenge) return
    submittingRef.current = true

    let correctAnswerText = challenge.answer
    if (challenge.type === 'image' && challenge.images) {
      const correctItems = challenge.images.filter((i) => i.isTarget).length
      correctAnswerText = `${correctItems} matching icons`
    } else if (challenge.type === 'slider' && challenge.sliderTarget !== undefined) {
      correctAnswerText = String(challenge.sliderTarget)
    }
    setLastCorrectAnswer(correctAnswerText)
    setStatus('showAnswer')

    const newAttempts = attempts + 1
    setAttempts(newAttempts)

    if (wrongAnswerTimeoutRef.current) clearTimeout(wrongAnswerTimeoutRef.current)
    wrongAnswerTimeoutRef.current = setTimeout(() => {
      if (newAttempts >= 4) {
        setStatus('cooldown')
        setCooldownTime(30)
        onError?.('Too many failed attempts')
      } else {
        loadNewChallenge(challenge.type)
        setStatus('challenge')
      }
    }, 1500)
  }, [attempts, loadNewChallenge, challenge, onError])

  const handleCorrect = useCallback(() => {
    submittingRef.current = true
    if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current)

    if (currentStep < requiredSteps) {
      setStatus('verifying')
      verifyTimeoutRef.current = setTimeout(() => {
        setCurrentStep((prev) => prev + 1)
        loadNewChallenge(challenge?.type)
        setStatus('challenge')
      }, 360)
      return
    }

    setStatus('verifying')
    verifyTimeoutRef.current = setTimeout(() => {
      setStatus('verified')
      const token = encodeCaptchaToken({
        t: Date.now(),
        s: siteKey,
        i: Math.max(1, interactionsRef.current),
        v: true,
        steps: Math.max(1, requiredSteps),
        r: Math.random().toString(36).slice(2, 11),
      })
      onVerify?.(token)

      if (expiryTimeoutRef.current) clearTimeout(expiryTimeoutRef.current)
      expiryTimeoutRef.current = setTimeout(() => {
        setStatus('expired')
        onExpire?.()
      }, TOKEN_TTL_MS)
    }, 360)
  }, [onVerify, onExpire, siteKey, currentStep, requiredSteps, loadNewChallenge, challenge?.type])

  const checkAnswer = useCallback(
    (explicitAnswer?: string) => {
      if (!challenge || status !== 'challenge' || submittingRef.current) return
      const answerToCheck = (explicitAnswer ?? userAnswer).trim()
      let correct = false

      switch (challenge.type) {
        case 'math':
        case 'pattern':
        case 'word':
        case 'sequence':
          correct = answerToCheck.toUpperCase() === challenge.answer.toUpperCase()
          break
        case 'typing':
          correct = answerToCheck.toUpperCase() === challenge.answer.toUpperCase()
          break
        case 'image': {
          const targetIds = challenge.images?.filter((i) => i.isTarget).map((i) => i.id) || []
          correct = isImageSelectionCorrect(selectedImages, targetIds)
          break
        }
        case 'slider':
          correct = Math.abs(sliderValue - (challenge.sliderTarget ?? 50)) <= 4
          break
        case 'puzzle':
          correct = puzzleSequence.join('') === '123456789'
          break
        case 'biometric':
          correct = holdProgressRef.current >= 100
          break
      }

      if (correct) handleCorrect()
      else handleWrong()
    },
    [challenge, status, userAnswer, selectedImages, sliderValue, puzzleSequence, handleCorrect, handleWrong]
  )

  // Auto-check typing when full length reached
  useEffect(() => {
    if (
      status === 'challenge' &&
      challenge?.type === 'typing' &&
      userAnswer.length === challenge.answer.length
    ) {
      const timer = setTimeout(() => checkAnswer(userAnswer), 160)
      return () => clearTimeout(timer)
    }
  }, [status, userAnswer, challenge, checkAnswer])

  // Auto-check image grid when exact target count is selected
  useEffect(() => {
    if (
      status === 'challenge' &&
      challenge?.type === 'image' &&
      challenge.targetCount &&
      selectedImages.length === challenge.targetCount
    ) {
      const timer = setTimeout(() => checkAnswer(), 320)
      return () => clearTimeout(timer)
    }
  }, [status, selectedImages, challenge, checkAnswer])

  // Auto-check puzzle when all 9 tapped
  useEffect(() => {
    if (status === 'challenge' && challenge?.type === 'puzzle' && puzzleSequence.length === 9) {
      const timer = setTimeout(() => checkAnswer(), 180)
      return () => clearTimeout(timer)
    }
  }, [status, puzzleSequence, challenge, checkAnswer])

  // Auto-verify slider automatically once user lands within target tolerance
  useEffect(() => {
    if (
      status === 'challenge' &&
      challenge?.type === 'slider' &&
      challenge.sliderTarget !== undefined &&
      Math.abs(sliderValue - challenge.sliderTarget) <= 4
    ) {
      const timer = setTimeout(() => checkAnswer(), 380)
      return () => clearTimeout(timer)
    }
  }, [status, sliderValue, challenge, checkAnswer])

  // Reliable pointer-based hold handler (works identically on touch + mouse)
  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (challenge?.type !== 'biometric' || status !== 'challenge' || submittingRef.current) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)

    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current)
    setIsHolding(true)
    holdStartRef.current = Date.now()
    holdProgressRef.current = 0
    setHoldProgress(0)

    const durationMs = 1300
    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100))
      holdProgressRef.current = pct
      setHoldProgress(pct)

      if (pct >= 100) {
        if (holdIntervalRef.current) clearInterval(holdIntervalRef.current)
        setIsHolding(false)
        handleCorrect()
      }
    }, 40)
  }

  const endHold = () => {
    if (!isHolding) return
    setIsHolding(false)
    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current)
    if (holdProgressRef.current < 100) {
      holdProgressRef.current = 0
      setHoldProgress(0)
    }
  }

  const toggleImage = (id: string) => {
    if (status !== 'challenge' || submittingRef.current) return
    setSelectedImages((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]))
  }

  const handlePuzzleTap = (num: number) => {
    if (status !== 'challenge' || submittingRef.current) return
    const expectedNext = puzzleSequence.length + 1
    if (num === expectedNext) {
      setPuzzleSequence((prev) => [...prev, num])
    }
  }

  return (
    <div
      data-testid="smart-captcha"
      data-status={status}
      className={`mx-auto w-full ${isCompact ? 'max-w-[310px]' : 'max-w-[380px]'}`}
    >
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {/* Original PicturaCAPTCHA Primary Verification Bar */}
        <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5 sm:py-4">
          {/* Left: Checkbox & Human Verification Label */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {(status === 'idle' || status === 'expired') && (
              <button
                type="button"
                onClick={startChallenge}
                aria-label="Verify you are human"
                className="group flex flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-md"
              >
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border-2 border-border bg-background transition-colors group-hover:border-primary" />
                <div className="min-w-0">
                  <span className="block text-[14px] font-semibold text-foreground leading-tight">
                    I am human
                  </span>
                  {status === 'expired' && (
                    <span className="mt-0.5 block text-[11px] text-primary">
                      Session expired — verify again
                    </span>
                  )}
                </div>
              </button>
            )}

            {(status === 'analyzing' || status === 'verifying') && (
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </span>
                <span className="text-[14px] font-medium text-muted-foreground">
                  {status === 'analyzing' ? 'Loading challenge...' : 'Verifying...'}
                </span>
              </div>
            )}

            {(status === 'challenge' || status === 'showAnswer') && (
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border-2 border-primary bg-primary/10">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[14px] font-semibold text-foreground leading-tight">
                    Complete check
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {challenge ? CHALLENGE_LABELS[challenge.type] : 'Human check'}
                  </span>
                </div>
              </div>
            )}

            {status === 'verified' && (
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <span className="block text-[14px] font-semibold text-foreground truncate leading-tight">
                    You are human
                  </span>
                  {siteKey === 'demo' && (
                    <button
                      type="button"
                      onClick={resetWidget}
                      className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      Try another challenge
                    </button>
                  )}
                </div>
              </div>
            )}

            {status === 'cooldown' && (
              <div className="flex items-center gap-3">
                <AlertCircle className="h-6 w-6 flex-shrink-0 text-destructive" />
                <span className="text-sm font-semibold text-destructive tabular-nums">
                  Wait {cooldownTime}s
                </span>
              </div>
            )}
          </div>

          {/* Right: Original Stacked PicturaCAPTCHA Brand Badge */}
          <div className="flex flex-col items-center flex-shrink-0 border-l border-border/70 pl-3.5 text-center leading-none">
            <PicturaIcon size={22} />
            <span className="mt-1 text-[11px] font-bold tracking-tight">
              <span className="text-primary">Pictura</span>
              <span className="text-foreground">CAPTCHA</span>
            </span>
            <div className="mt-1 flex items-center gap-1 text-[9px] text-muted-foreground">
              <a href="/captcha/privacy" className="hover:text-foreground transition-colors">
                Privacy
              </a>
              <span aria-hidden="true">·</span>
              <a href="/legal" className="hover:text-foreground transition-colors">
                Terms
              </a>
            </div>
          </div>
        </div>

        {/* Expandable Interactive Challenge Panel */}
        <AnimatePresence initial={false}>
          {(status === 'challenge' || status === 'showAnswer') && (
            <motion.div
              key="challenge-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-border bg-background/85"
            >
              <div className="p-4 sm:p-5">
                {status === 'showAnswer' && (
                  <div className="py-3 text-center">
                    <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                      <AlertCircle className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">Not quite — loading a new check</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Expected:{' '}
                      <span className="font-semibold text-primary">{lastCorrectAnswer}</span>
                    </p>
                  </div>
                )}

                {status === 'challenge' && challenge && (
                  <div className="space-y-3.5">
                    {/* Challenge Header with Type Label & Refresh Button */}
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground leading-snug">
                        {challenge.question}
                      </p>
                      <button
                        type="button"
                        onClick={() => loadNewChallenge(challenge.type)}
                        aria-label="Load a different challenge"
                        title="Try a different challenge"
                        className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {requiredSteps > 1 && (
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${((currentStep - 1) / requiredSteps) * 100}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                          {currentStep}/{requiredSteps}
                        </span>
                      </div>
                    )}

                    {/* Multiple choice options */}
                    {challenge.options && (
                      <div className="grid grid-cols-2 gap-2">
                        {challenge.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => checkAnswer(opt)}
                            className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary/5"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Image selection */}
                    {challenge.type === 'image' && challenge.images && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          {challenge.images.map((img) => {
                            const IconComponent = img.icon
                            const active = selectedImages.includes(img.id)
                            return (
                              <button
                                key={img.id}
                                type="button"
                                onClick={() => toggleImage(img.id)}
                                aria-label={img.label}
                                aria-pressed={active}
                                className={`flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border transition-colors ${
                                  active
                                    ? 'border-primary bg-primary/10 text-primary'
                                    : 'border-border bg-card text-foreground hover:border-primary/40'
                                }`}
                              >
                                <IconComponent className="h-5 w-5" />
                                <span className="text-[11px] font-medium opacity-85">{img.label}</span>
                              </button>
                            )
                          })}
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-mono tabular-nums">
                            Selected {selectedImages.length} / {challenge.targetCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => checkAnswer()}
                            disabled={selectedImages.length === 0}
                            className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Typing */}
                    {challenge.type === 'typing' && (
                      <div className="space-y-2.5">
                        <div className="flex h-12 items-center justify-center rounded-xl border border-border bg-secondary/50">
                          <span
                            className="font-mono text-lg font-bold tracking-[0.3em] text-foreground select-none"
                            style={{ fontStyle: 'italic' }}
                          >
                            {challenge.distortedText}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={userAnswer}
                            onChange={(e) =>
                              setUserAnswer(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                checkAnswer(userAnswer)
                              }
                            }}
                            placeholder="Type 5 characters"
                            maxLength={challenge.answer.length}
                            aria-label="Type the verification characters"
                            autoComplete="off"
                            className="h-10 flex-1 rounded-xl border border-border bg-card px-3.5 font-mono text-sm uppercase tracking-widest text-foreground outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => checkAnswer(userAnswer)}
                            disabled={userAnswer.length === 0}
                            className="h-10 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Slider (Auto-verifies on reaching target or Verify click) */}
                    {challenge.type === 'slider' && (
                      <div className="space-y-2.5">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={sliderValue}
                          aria-label={challenge.question}
                          onChange={(e) => setSliderValue(parseInt(e.target.value, 10))}
                          onPointerUp={() => checkAnswer()}
                          onTouchEnd={() => checkAnswer()}
                          className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                        />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-mono tabular-nums">
                            Current: <strong className="text-foreground">{sliderValue}</strong> (target {challenge.sliderTarget})
                          </span>
                          <button
                            type="button"
                            onClick={() => checkAnswer()}
                            className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Puzzle 1-9 */}
                    {challenge.type === 'puzzle' && challenge.puzzlePieces && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          {challenge.puzzlePieces.map((num) => {
                            const isSelected = puzzleSequence.includes(num)
                            const isNext = num === puzzleSequence.length + 1
                            return (
                              <button
                                key={num}
                                type="button"
                                onClick={() => handlePuzzleTap(num)}
                                disabled={isSelected}
                                className={`flex aspect-square items-center justify-center rounded-xl border text-base font-bold transition-colors ${
                                  isSelected
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : isNext
                                      ? 'border-primary/60 bg-primary/10 text-primary'
                                      : 'border-border bg-card text-foreground hover:border-primary/40'
                                }`}
                              >
                                {num}
                              </button>
                            )
                          })}
                        </div>
                        <p className="text-center font-mono text-xs text-muted-foreground tabular-nums">
                          Next number: <strong className="text-primary">{puzzleSequence.length + 1}</strong> · {puzzleSequence.length}/9
                        </p>
                      </div>
                    )}

                    {/* Press & Hold */}
                    {challenge.type === 'biometric' && (
                      <div className="space-y-2.5 py-1.5 text-center">
                        <button
                          type="button"
                          onPointerDown={startHold}
                          onPointerUp={endHold}
                          onPointerCancel={endHold}
                          onPointerLeave={endHold}
                          style={{ touchAction: 'none' }}
                          aria-label="Press and hold to verify you are human"
                          className={`relative mx-auto flex h-24 w-24 select-none items-center justify-center rounded-full border-2 transition-colors ${
                            isHolding
                              ? 'border-primary bg-primary/10'
                              : 'border-border bg-card hover:border-primary/60'
                          }`}
                        >
                          <svg
                            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                            viewBox="0 0 96 96"
                          >
                            <circle
                              cx="48"
                              cy="48"
                              r="42"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="4"
                              className="text-secondary"
                            />
                            <circle
                              cx="48"
                              cy="48"
                              r="42"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="4"
                              strokeDasharray={`${(holdProgress / 100) * 264} 264`}
                              className="text-primary"
                            />
                          </svg>
                          <div className="flex flex-col items-center">
                            <Fingerprint className="h-6 w-6 text-primary" />
                            <span className="mt-1 font-mono text-xs font-medium text-foreground tabular-nums">
                              {isHolding ? `${holdProgress}%` : 'Hold'}
                            </span>
                          </div>
                        </button>
                        <p className="text-xs text-muted-foreground">
                          Press and hold for 1.3s until complete
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
