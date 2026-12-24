/**
 * Sample data for all modules - to be replaced with Supabase services later.
 * Each module exports sample data structures that pages can import.
 */

// Overview sample data
export const overviewSampleData = {
  stats: [
    { title: 'Active Leads', value: 47, subtitle: 'New this month' },
    { title: 'Deals Won', value: 12, subtitle: 'Close rate 25%' },
    { title: 'Articles Published', value: 8, subtitle: 'This quarter' },
    { title: 'Tasks Complete', value: 15, subtitle: 'Out of 20' },
  ],
  charts: [
    {
      id: 'leads-by-source',
      title: 'Leads by Source',
      type: 'bar',
      data: [
        { name: 'Email', score: 24, date: 'Jan' },
        { name: 'Social', score: 18, date: 'Feb' },
        { name: 'Referral', score: 12, date: 'Mar' },
        { name: 'Organic', score: 30, date: 'Apr' },
      ],
    },
    {
      id: 'monthly-performance',
      title: 'Monthly Performance',
      type: 'line',
      data: [
        { name: 'Jan', score: 45, date: 'Jan' },
        { name: 'Feb', score: 52, date: 'Feb' },
        { name: 'Mar', score: 61, date: 'Mar' },
        { name: 'Apr', score: 57, date: 'Apr' },
        { name: 'May', score: 73, date: 'May' },
        { name: 'Jun', score: 68, date: 'Jun' },
      ],
    },
  ],
}

// Content Studio sample data
export const contentSampleData = {
  articles: [],
  placeholder: 'No articles found. Create your first blog post.',
}

// CRM sample data
export const crmSampleData = {
  leads: [],
  placeholder: 'No leads found. Add your first lead.',
}

// Analytics sample data
export const analyticsSampleData = {
  metrics: [],
  placeholder: 'No metrics available.',
}

// Tasks sample data
export const tasksSampleData = {
  tasks: [],
  placeholder: 'No tasks found. Create your first task.',
}

// Knowledge sample data
export const knowledgeSampleData = {
  articles: [],
  placeholder: 'No articles found.',
}

// Integrations sample data
export const integrationsSampleData = {
  integrations: [],
  placeholder: 'No integrations found.',
}

// Settings sample data
export const settingsSampleData = {
  settings: [],
  placeholder: 'No settings found.',
}
