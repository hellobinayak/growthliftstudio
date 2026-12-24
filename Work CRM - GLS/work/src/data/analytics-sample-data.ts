import type { ChartDataPoint } from '@/components/ui/chart-panel'

export type AnalyticsRange = '7d' | '30d' | '90d' | 'ytd'
export type AnalyticsTab = 'executive' | 'youtube' | 'website' | 'content'

export interface YouTubeVideoRow {
  id: string
  title: string
  channel: 'GrowthLift Studio' | 'Personal Channel'
  publishedDate: string
  views: number
  watchHours: number
  ctr: number
  avgViewDuration: string
  subscribersGained: number
}

export interface LandingPageRow {
  id: string
  path: string
  users: number
  engagementRate: number
  keyEvents: number
  organicClicks: number
  impressions: number
  avgPosition: number
}

export interface AnalyticsRangeDataset {
  executive: {
    trafficUsers: { value: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    keyEvents: { value: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    youtubeViews: { value: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    leadsAcquired: { value: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    contentPublished: { value: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    trafficTrend: ChartDataPoint[]
    channelConversions: ChartDataPoint[]
  }
  youtube: {
    views: { value: string; delta: string }
    watchHours: { value: string; delta: string }
    avgCtr: { value: string; delta: string }
    subscribersGained: { value: string; delta: string }
    viewsOverTime: ChartDataPoint[]
    byChannel: ChartDataPoint[]
    videos: YouTubeVideoRow[]
  }
  website: {
    users: { value: string; delta: string }
    sessions: { value: string; delta: string }
    engagementRate: { value: string; delta: string }
    keyEvents: { value: string; delta: string }
    organicClicks: { value: string; delta: string }
    organicImpressions: { value: string; delta: string }
    avgCtr: { value: string; delta: string }
    avgPosition: { value: string; delta: string }
    organicTrend: ChartDataPoint[]
    trafficSources: ChartDataPoint[]
    landingPages: LandingPageRow[]
  }
}

const YOUTUBE_VIDEOS: YouTubeVideoRow[] = [
  {
    id: 'yt-1',
    title: 'Google Ads Campaign Structure for Remodelers',
    channel: 'GrowthLift Studio',
    publishedDate: '2026-12-10',
    views: 4820,
    watchHours: 412,
    ctr: 6.8,
    avgViewDuration: '5:08',
    subscribersGained: 94,
  },
  {
    id: 'yt-2',
    title: 'How We Booked 14 Qualified Calls in 30 Days',
    channel: 'GrowthLift Studio',
    publishedDate: '2026-12-17',
    views: 3190,
    watchHours: 248,
    ctr: 5.9,
    avgViewDuration: '4:40',
    subscribersGained: 61,
  },
  {
    id: 'yt-3',
    title: 'Building an Internal Agency OS from Scratch',
    channel: 'Personal Channel',
    publishedDate: '2026-12-03',
    views: 2140,
    watchHours: 196,
    ctr: 5.4,
    avgViewDuration: '5:29',
    subscribersGained: 43,
  },
  {
    id: 'yt-4',
    title: '3 Negative Keyword Mistakes Killing Local ROI',
    channel: 'GrowthLift Studio',
    publishedDate: '2026-11-26',
    views: 6410,
    watchHours: 388,
    ctr: 7.4,
    avgViewDuration: '3:38',
    subscribersGained: 118,
  },
  {
    id: 'yt-5',
    title: 'Why I Stopped Using Spreadsheets for Client Outreach',
    channel: 'Personal Channel',
    publishedDate: '2026-11-18',
    views: 1580,
    watchHours: 112,
    ctr: 4.9,
    avgViewDuration: '4:15',
    subscribersGained: 27,
  },
]

const LANDING_PAGES: LandingPageRow[] = [
  {
    id: 'lp-1',
    path: '/blog/local-seo-checklist',
    users: 1840,
    engagementRate: 68.4,
    keyEvents: 38,
    organicClicks: 1420,
    impressions: 24600,
    avgPosition: 6.2,
  },
  {
    id: 'lp-2',
    path: '/blog/google-ads-for-remodelers',
    users: 1320,
    engagementRate: 71.2,
    keyEvents: 44,
    organicClicks: 980,
    impressions: 18900,
    avgPosition: 4.8,
  },
  {
    id: 'lp-3',
    path: '/case-studies/14-qualified-calls',
    users: 890,
    engagementRate: 74.9,
    keyEvents: 52,
    organicClicks: 410,
    impressions: 6200,
    avgPosition: 8.1,
  },
  {
    id: 'lp-4',
    path: '/services/paid-search',
    users: 640,
    engagementRate: 61.5,
    keyEvents: 29,
    organicClicks: 310,
    impressions: 9400,
    avgPosition: 11.4,
  },
]

export const analyticsSampleData: Record<AnalyticsRange, AnalyticsRangeDataset> = {
  '7d': {
    executive: {
      trafficUsers: { value: '1,240', delta: '+9%', trend: 'up' },
      keyEvents: { value: '41', delta: '+14%', trend: 'up' },
      youtubeViews: { value: '4,180', delta: '+18%', trend: 'up' },
      leadsAcquired: { value: '11', delta: '+22%', trend: 'up' },
      contentPublished: { value: '3', delta: '+1', trend: 'up' },
      trafficTrend: [
        { label: 'Mon', value: 162 },
        { label: 'Tue', value: 188 },
        { label: 'Wed', value: 174 },
        { label: 'Thu', value: 210 },
        { label: 'Fri', value: 196 },
        { label: 'Sat', value: 148 },
        { label: 'Sun', value: 162 },
      ],
      channelConversions: [
        { label: 'Organic', value: 17 },
        { label: 'YouTube', value: 11 },
        { label: 'Referral', value: 7 },
        { label: 'Outreach', value: 6 },
      ],
    },
    youtube: {
      views: { value: '4,180', delta: '+18%' },
      watchHours: { value: '318', delta: '+12%' },
      avgCtr: { value: '6.2%', delta: '+0.4%' },
      subscribersGained: { value: '84', delta: '+15%' },
      viewsOverTime: [
        { label: 'Mon', value: 480 },
        { label: 'Tue', value: 620 },
        { label: 'Wed', value: 540 },
        { label: 'Thu', value: 710 },
        { label: 'Fri', value: 680 },
        { label: 'Sat', value: 590 },
        { label: 'Sun', value: 560 },
      ],
      byChannel: [
        { label: 'GrowthLift YT', value: 2940 },
        { label: 'Personal YT', value: 1240 },
      ],
      videos: YOUTUBE_VIDEOS,
    },
    website: {
      users: { value: '1,240', delta: '+9%' },
      sessions: { value: '1,580', delta: '+11%' },
      engagementRate: { value: '67.4%', delta: '+2.1%' },
      keyEvents: { value: '41', delta: '+14%' },
      organicClicks: { value: '740', delta: '+12%' },
      organicImpressions: { value: '14,200', delta: '+8%' },
      avgCtr: { value: '5.2%', delta: '+0.3%' },
      avgPosition: { value: '7.4', delta: '-0.8' },
      organicTrend: [
        { label: 'Mon', value: 96 },
        { label: 'Tue', value: 112 },
        { label: 'Wed', value: 108 },
        { label: 'Thu', value: 126 },
        { label: 'Fri', value: 114 },
        { label: 'Sat', value: 88 },
        { label: 'Sun', value: 96 },
      ],
      trafficSources: [
        { label: 'Organic Search', value: 640 },
        { label: 'Direct', value: 290 },
        { label: 'YouTube', value: 190 },
        { label: 'Social', value: 120 },
      ],
      landingPages: LANDING_PAGES,
    },
  },
  '30d': {
    executive: {
      trafficUsers: { value: '4,890', delta: '+14%', trend: 'up' },
      keyEvents: { value: '163', delta: '+19%', trend: 'up' },
      youtubeViews: { value: '18,140', delta: '+24%', trend: 'up' },
      leadsAcquired: { value: '42', delta: '+14%', trend: 'up' },
      contentPublished: { value: '14', delta: '+18%', trend: 'up' },
      trafficTrend: [
        { label: 'W1', value: 1040 },
        { label: 'W2', value: 1180 },
        { label: 'W3', value: 1260 },
        { label: 'W4', value: 1410 },
      ],
      channelConversions: [
        { label: 'Organic', value: 64 },
        { label: 'YouTube', value: 41 },
        { label: 'Referral', value: 31 },
        { label: 'Outreach', value: 27 },
      ],
    },
    youtube: {
      views: { value: '18,140', delta: '+24%' },
      watchHours: { value: '1,356', delta: '+19%' },
      avgCtr: { value: '6.1%', delta: '+0.6%' },
      subscribersGained: { value: '343', delta: '+21%' },
      viewsOverTime: [
        { label: 'W1', value: 3680 },
        { label: 'W2', value: 4410 },
        { label: 'W3', value: 4720 },
        { label: 'W4', value: 5330 },
      ],
      byChannel: [
        { label: 'GrowthLift YT', value: 14420 },
        { label: 'Personal YT', value: 3720 },
      ],
      videos: YOUTUBE_VIDEOS,
    },
    website: {
      users: { value: '4,890', delta: '+14%' },
      sessions: { value: '6,210', delta: '+16%' },
      engagementRate: { value: '68.8%', delta: '+3.2%' },
      keyEvents: { value: '163', delta: '+19%' },
      organicClicks: { value: '3,120', delta: '+17%' },
      organicImpressions: { value: '59,100', delta: '+13%' },
      avgCtr: { value: '5.3%', delta: '+0.4%' },
      avgPosition: { value: '6.9', delta: '-1.2' },
      organicTrend: [
        { label: 'W1', value: 680 },
        { label: 'W2', value: 740 },
        { label: 'W3', value: 810 },
        { label: 'W4', value: 890 },
      ],
      trafficSources: [
        { label: 'Organic Search', value: 2640 },
        { label: 'Direct', value: 1080 },
        { label: 'YouTube', value: 730 },
        { label: 'Social', value: 440 },
      ],
      landingPages: LANDING_PAGES,
    },
  },
  '90d': {
    executive: {
      trafficUsers: { value: '13,920', delta: '+28%', trend: 'up' },
      keyEvents: { value: '458', delta: '+31%', trend: 'up' },
      youtubeViews: { value: '52,600', delta: '+34%', trend: 'up' },
      leadsAcquired: { value: '118', delta: '+31%', trend: 'up' },
      contentPublished: { value: '38', delta: '+24%', trend: 'up' },
      trafficTrend: [
        { label: 'Oct', value: 4120 },
        { label: 'Nov', value: 4680 },
        { label: 'Dec', value: 5120 },
      ],
      channelConversions: [
        { label: 'Organic', value: 184 },
        { label: 'YouTube', value: 118 },
        { label: 'Referral', value: 86 },
        { label: 'Outreach', value: 70 },
      ],
    },
    youtube: {
      views: { value: '52,600', delta: '+34%' },
      watchHours: { value: '3,980', delta: '+29%' },
      avgCtr: { value: '6.0%', delta: '+0.8%' },
      subscribersGained: { value: '982', delta: '+27%' },
      viewsOverTime: [
        { label: 'Oct', value: 14800 },
        { label: 'Nov', value: 17900 },
        { label: 'Dec', value: 19900 },
      ],
      byChannel: [
        { label: 'GrowthLift YT', value: 41200 },
        { label: 'Personal YT', value: 11400 },
      ],
      videos: YOUTUBE_VIDEOS,
    },
    website: {
      users: { value: '13,920', delta: '+28%' },
      sessions: { value: '17,840', delta: '+26%' },
      engagementRate: { value: '66.9%', delta: '+2.4%' },
      keyEvents: { value: '458', delta: '+31%' },
      organicClicks: { value: '8,940', delta: '+25%' },
      organicImpressions: { value: '174,200', delta: '+22%' },
      avgCtr: { value: '5.1%', delta: '+0.3%' },
      avgPosition: { value: '7.6', delta: '-1.5' },
      organicTrend: [
        { label: 'Oct', value: 2680 },
        { label: 'Nov', value: 3010 },
        { label: 'Dec', value: 3250 },
      ],
      trafficSources: [
        { label: 'Organic Search', value: 7420 },
        { label: 'Direct', value: 3120 },
        { label: 'YouTube', value: 2040 },
        { label: 'Social', value: 1340 },
      ],
      landingPages: LANDING_PAGES,
    },
  },
  ytd: {
    executive: {
      trafficUsers: { value: '44,680', delta: '+46%', trend: 'up' },
      keyEvents: { value: '1,420', delta: '+42%', trend: 'up' },
      youtubeViews: { value: '164,200', delta: '+58%', trend: 'up' },
      leadsAcquired: { value: '294', delta: '+36%', trend: 'up' },
      contentPublished: { value: '86', delta: '+42%', trend: 'up' },
      trafficTrend: [
        { label: 'Jul', value: 3100 },
        { label: 'Aug', value: 3420 },
        { label: 'Sep', value: 3890 },
        { label: 'Oct', value: 4120 },
        { label: 'Nov', value: 4680 },
        { label: 'Dec', value: 5120 },
      ],
      channelConversions: [
        { label: 'Organic', value: 590 },
        { label: 'YouTube', value: 368 },
        { label: 'Referral', value: 248 },
        { label: 'Outreach', value: 214 },
      ],
    },
    youtube: {
      views: { value: '164,200', delta: '+58%' },
      watchHours: { value: '12,480', delta: '+49%' },
      avgCtr: { value: '5.9%', delta: '+1.1%' },
      subscribersGained: { value: '3,120', delta: '+44%' },
      viewsOverTime: [
        { label: 'Jul', value: 10200 },
        { label: 'Aug', value: 11800 },
        { label: 'Sep', value: 13600 },
        { label: 'Oct', value: 14800 },
        { label: 'Nov', value: 17900 },
        { label: 'Dec', value: 19900 },
      ],
      byChannel: [
        { label: 'GrowthLift YT', value: 129400 },
        { label: 'Personal YT', value: 34800 },
      ],
      videos: YOUTUBE_VIDEOS,
    },
    website: {
      users: { value: '44,680', delta: '+46%' },
      sessions: { value: '56,900', delta: '+41%' },
      engagementRate: { value: '65.8%', delta: '+3.8%' },
      keyEvents: { value: '1,420', delta: '+42%' },
      organicClicks: { value: '28,400', delta: '+39%' },
      organicImpressions: { value: '542,000', delta: '+34%' },
      avgCtr: { value: '5.2%', delta: '+0.5%' },
      avgPosition: { value: '7.9', delta: '-2.1' },
      organicTrend: [
        { label: 'Jul', value: 2040 },
        { label: 'Aug', value: 2210 },
        { label: 'Sep', value: 2490 },
        { label: 'Oct', value: 2680 },
        { label: 'Nov', value: 3010 },
        { label: 'Dec', value: 3250 },
      ],
      trafficSources: [
        { label: 'Organic Search', value: 23800 },
        { label: 'Direct', value: 10200 },
        { label: 'YouTube', value: 6420 },
        { label: 'Social', value: 4260 },
      ],
      landingPages: LANDING_PAGES,
    },
  },
}
