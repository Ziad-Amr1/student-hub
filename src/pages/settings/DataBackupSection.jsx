import { Link } from 'react-router-dom'
import { ArrowRight, Database } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { useSettings } from '../../context/SettingsContext'

export default function DataBackupSection() {
  const { t } = useSettings()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="w-5 h-5 text-primary" aria-hidden="true" />
          <span>{t('settings.data.title')}</span>
        </CardTitle>
        <CardDescription>{t('settings.data.description')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-body-small text-muted-foreground">
          {t('settings.data.stageNotice')}
        </p>
        <div>
          <Button as={Link} to="/profile" variant="outline" size="sm">
            <span>{t('settings.data.portabilityLink')}</span>
            <ArrowRight className="w-4 h-4 rtl:scale-x-[-1]" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
