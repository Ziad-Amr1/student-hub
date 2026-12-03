import { Play, Pause, RotateCcw, FastForward } from 'lucide-react'
import Button from '../../components/ui/Button'
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/Tabs'
import { formatTimeLeft, calculateProgressPercent, FOCUS_PRESETS } from '../../utils/focus'
import { cx } from '../../utils/cx'

export default function TimerDisplay({
  mode, // 'work' | 'break'
  timeLeft,
  totalDuration,
  isRunning,
  selectedPreset,
  onSelectPreset,
  onToggleStart,
  onReset,
  onSkip,
}) {
  const percent = calculateProgressPercent(timeLeft, totalDuration)
  const radius = 100
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percent / 100) * circumference

  const isBreak = mode === 'break'

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-xs">
      {/* shadcn/ui Tabs for Preset Selector */}
      <Tabs
        value={selectedPreset.id}
        onValueChange={(val) => {
          const matched = FOCUS_PRESETS.find((p) => p.id === val)
          if (matched && !isRunning) onSelectPreset(matched)
        }}
        className="mb-6"
      >
        <TabsList className="bg-surface-muted p-1 rounded-lg">
          {FOCUS_PRESETS.map((preset) => (
            <TabsTrigger
              key={preset.id}
              value={preset.id}
              disabled={isRunning}
              className="px-3.5 py-1.5 text-xs font-semibold font-mono"
            >
              {preset.name} ({preset.workMinutes}m)
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Circular Progress Ring */}
      <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center mb-6">
        <svg className="w-full h-full transform -rotate-90">
          {/* Background Track */}
          <circle
            cx="50%"
            cy="50%"
            r={radius}
            className="stroke-surface-muted fill-none"
            strokeWidth="8"
          />
          {/* Active Progress Arc */}
          <circle
            cx="50%"
            cy="50%"
            r={radius}
            className={cx(
              'fill-none transition-[stroke-dashoffset] duration-500 ease-linear',
              isBreak ? 'stroke-emerald-500' : 'stroke-primary'
            )}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        {/* Center Time & Status */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span
            className={cx(
              'inline-flex items-center gap-1 text-[11px] font-bold uppercase font-mono px-2 py-0.5 rounded-full mb-1',
              isBreak
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'bg-primary/10 text-primary border border-primary/20'
            )}
          >
            {isBreak ? '☕ Rest Break' : '🎯 Study Focus'}
          </span>

          <span className="bidi-isolate-ltr text-4xl sm:text-5xl font-mono font-bold tracking-tight text-foreground select-none">
            {formatTimeLeft(timeLeft)}
          </span>

          <span className="text-caption text-muted-foreground mt-1 font-mono">
            {percent}% completed
          </span>
        </div>
      </div>

      {/* Main Controls - High contrast & proper background */}
      <div className="flex items-center gap-3">
        <Button
          size="lg"
          onClick={onToggleStart}
          className="h-11 px-8 gap-2 font-bold text-body-small min-w-[130px] bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs border border-transparent"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>{timeLeft < totalDuration ? 'Resume' : 'Start'}</span>
            </>
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onReset}
          title="Reset timer"
          className="h-11 w-11 border border-input bg-surface text-foreground hover:bg-surface-muted"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onSkip}
          title={isBreak ? 'Skip to Focus' : 'Skip to Break'}
          className="h-11 w-11 border border-input bg-surface text-foreground hover:bg-surface-muted"
        >
          <FastForward className="w-4 h-4 rtl:scale-x-[-1]" />
        </Button>
      </div>
    </div>
  )
}
