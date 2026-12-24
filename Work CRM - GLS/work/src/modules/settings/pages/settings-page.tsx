import { settingsSampleData } from '@/data/sample-data'

export const SettingsPage = () => {
  const settings = settingsSampleData.settings || []
  const placeholder = settingsSampleData.placeholder || 'No settings found.'

  if (settings.length > 0) {
    return (
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
            <p className="text-white/60">Configure your account settings</p>
          </header>
          <div className="text-white/50 text-sm py-8">
            <span className="animate-spin inline-block mr-2">...</span>
            {placeholder}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
          <p className="text-white/60">Configure your account settings</p>
        </header>
        <div className="text-white/50 text-sm py-8">
          <span className="animate-spin inline-block mr-2">...</span>
          {placeholder}
        </div>
      </div>
    </section>
  )
}
