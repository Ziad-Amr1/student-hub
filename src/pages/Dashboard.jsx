import PageHeader from '../components/layout/PageHeader'
import { getGreetingKey } from '../utils/greeting'
import { useTasks } from '../hooks/useTasks'
import { useSettings } from '../context/SettingsContext'
import { normalizeTaskStatus } from '../utils/taskStatus'
import { STATUS_VISUALS } from '../constants/cardStatus'
import { CircleCheckBig, CircleDashed, CircleDot, ListTodo } from 'lucide-react'
import StatCard from './dashboard/StatCard'
import DeadlineCountdown from './dashboard/DeadlineCountdown'
import QuickTaskInput from './dashboard/QuickTaskInput'
import QuickActions from './dashboard/QuickActions'
import RecentTasks from './dashboard/RecentTasks'
import LearningProgress from './dashboard/LearningProgress'
import StudyHeatmap from './dashboard/StudyHeatmap'
import Scratchpad from './dashboard/Scratchpad'

export default function Dashboard() {
  const { tasks } = useTasks()
  const { t, formatNumber } = useSettings()
  const total = tasks.length
  const unstartedCount = tasks.filter(
    (task) => normalizeTaskStatus(task.status) === 'unstarted'
  ).length
  const inProgressCount = tasks.filter((task) => task.status === 'in-progress').length
  const doneCount = tasks.filter((task) => task.status === 'done').length

  const stats = [
    { label: t('dashboard.stats.total'), value: formatNumber(total), Icon: ListTodo },
    {
      label: t('dashboard.stats.unstarted'),
      value: formatNumber(unstartedCount),
      Icon: CircleDashed,
    },
    {
      label: t('dashboard.stats.inProgress'),
      value: formatNumber(inProgressCount),
      badge: {
        label: t('dashboard.stats.activeBadge'),
        variant: STATUS_VISUALS['in-progress'].badgeVariant,
      },
      Icon: CircleDot,
    },
    {
      label: t('dashboard.stats.completed'),
      value: formatNumber(doneCount),
      badge: {
        label: t('dashboard.stats.keepGoingBadge'),
        variant: STATUS_VISUALS.done.badgeVariant,
      },
      Icon: CircleCheckBig,
    },
  ]

  return (
    <div className="flex flex-col gap-(--layout-section-gap)">
      <div className="flex flex-col gap-(--space-6)">
        <PageHeader
          title={`${t(getGreetingKey())}!`}
          description={t('dashboard.subtitle')}
        />
        <DeadlineCountdown />
        <QuickTaskInput />
        <QuickActions />
      </div>
      <section aria-label={t('dashboard.statsAria')}>
        <h2 className="sr-only">{t('dashboard.statsAria')}</h2>
        <div className="grid grid-cols-1 gap-(--layout-card-gap) sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>
      </section>
      <section
        aria-label={t('dashboard.recentActivityAria')}
        className="grid grid-cols-1 gap-(--layout-card-gap) lg:grid-cols-5"
      >
        <h2 className="sr-only">{t('dashboard.recentActivityAria')}</h2>
        <RecentTasks className="lg:col-span-3" />
        <LearningProgress className="lg:col-span-2" />
      </section>
      <section aria-label={t('dashboard.heatmapAria')}>
        <StudyHeatmap />
      </section>
      <section aria-label={t('dashboard.scratchpadAria')}>
        <Scratchpad />
      </section>
    </div>
  )
}
