import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { useLearning } from '../../hooks/useLearning'

export default function SkillsList({ skills = [] }) {
  const { learning } = useLearning()
  const activeSkillSpaces = learning?.filter((l) => l.category === 'skill') || []

  const hasAnySkills = skills.length > 0 || activeSkillSpaces.length > 0

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-(--font-size-h4) font-bold flex items-center gap-2">
          <span>Skills & Competencies</span>
          {activeSkillSpaces.length > 0 && (
            <Badge variant="primary" size="sm">
              {activeSkillSpaces.length} tracked
            </Badge>
          )}
        </h3>
      </div>

      {!hasAnySkills ? (
        <p className="text-body-small text-muted-foreground">
          No skills added yet. Add skills in your profile or create a Skill learning space.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Active Skill Learning Spaces */}
          {activeSkillSpaces.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-caption font-semibold text-muted-foreground uppercase tracking-wider">
                Active Skill Spaces
              </span>
              <ul className="flex flex-wrap gap-2">
                {activeSkillSpaces.map((space) => {
                  const isDone = space.status === 'completed' || space.progress >= 100
                  return (
                    <li key={space.id}>
                      <Link
                        to="/learning"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-surface hover:bg-surface-muted transition-colors text-caption font-medium text-foreground"
                        title={`View ${space.title} in Learning`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span>{space.title}</span>
                        <span className="text-muted-foreground font-mono">
                          ({isDone ? '✓ 100%' : `${space.progress}%`})
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {/* Profile Skill Tags */}
          {skills.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {activeSkillSpaces.length > 0 && (
                <span className="text-caption font-semibold text-muted-foreground uppercase tracking-wider">
                  Profile Skill Tags
                </span>
              )}
              <ul className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <li key={skill}>
                    <Badge variant="secondary">{skill}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
