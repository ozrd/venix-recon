import { z } from 'zod'
import { BaseScanner, type ScannerMetadata } from './base-scanner'
import { SafeHttpClient } from './safe-http-client'
import { getCache, setCache } from '../db/cache'
import type { ScanResult, SourceResult, UsernameProfile } from '@shared/types'


interface PlatformConfig {
  name: string
  url: string
  profileUrl: (username: string) => string
  checkExists: (client: SafeHttpClient, username: string) => Promise<UsernameProfile>
}

const httpClient = new SafeHttpClient({
  timeout: 5000,
  tokensPerInterval: 15,
  intervalMs: 1000
})

const githubSchema = z.object({
  login: z.string(),
  name: z.string().nullable().optional(),
  avatar_url: z.string().optional(),
  bio: z.string().nullable().optional(),
  followers: z.number().optional(),
  following: z.number().optional(),
  public_repos: z.number().optional(),
  created_at: z.string().optional(),
  blog: z.string().nullable().optional(),
  twitter_username: z.string().nullable().optional(),
  location: z.string().nullable().optional()
})

const redditSchema = z.object({
  data: z.object({
    subreddit: z.object({
      display_name: z.string().optional(),
      public_description: z.string().optional(),
      subscribers: z.number().optional(),
      created_utc: z.number().optional(),
      url: z.string().optional()
    })
  })
})

const platforms: PlatformConfig[] = [
  {
    name: 'GitHub',
    url: 'https://github.com',
    profileUrl: (u) => `https://github.com/${u}`,
    checkExists: async (client, username) => {
      try {
        const { data } = await client.get(
          `https://api.github.com/users/${username}`,
          githubSchema,
          { headers: { Accept: 'application/vnd.github.v3+json' } }
        )
        return {
          platform: 'GitHub',
          url: `https://github.com/${username}`,
          found: true,
          displayName: data.name ?? data.login,
          avatarUrl: data.avatar_url,
          bio: data.bio ?? undefined,
          followers: data.followers,
          following: data.following,
          posts: data.public_repos,
          accountCreated: data.created_at
        }
      } catch {
        return { platform: 'GitHub', url: `https://github.com/${username}`, found: false }
      }
    }
  },
  {
    name: 'Reddit',
    url: 'https://reddit.com',
    profileUrl: (u) => `https://reddit.com/u/${u}`,
    checkExists: async (client, username) => {
      try {
        const { data } = await client.get(
          `https://www.reddit.com/user/${username}/about.json`,
          redditSchema,
          { headers: { 'User-Agent': 'Venix-Recon/1.0' } }
        )
        const sub = data.data.subreddit
        return {
          platform: 'Reddit',
          url: `https://reddit.com/u/${username}`,
          found: true,
          displayName: sub?.display_name ?? username,
          bio: sub?.public_description,
          followers: sub?.subscribers,
          accountCreated: sub?.created_utc ? new Date(sub.created_utc * 1000).toISOString() : undefined
        }
      } catch {
        return { platform: 'Reddit', url: `https://reddit.com/u/${username}`, found: false }
      }
    }
  },
  {
    name: 'Twitter/X',
    url: 'https://twitter.com',
    profileUrl: (u) => `https://twitter.com/${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://twitter.com/${username}`, {
          method: 'HEAD'
        })
        return {
          platform: 'Twitter/X',
          url: `https://twitter.com/${username}`,
          found: response.ok || response.status !== 404
        }
      } catch {
        return { platform: 'Twitter/X', url: `https://twitter.com/${username}`, found: false }
      }
    }
  },
  {
    name: 'Instagram',
    url: 'https://instagram.com',
    profileUrl: (u) => `https://instagram.com/${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://www.instagram.com/${username}/`, {
          method: 'HEAD'
        })
        return {
          platform: 'Instagram',
          url: `https://instagram.com/${username}`,
          found: response.ok
        }
      } catch {
        return { platform: 'Instagram', url: `https://instagram.com/${username}`, found: false }
      }
    }
  },
  {
    name: 'Telegram',
    url: 'https://t.me',
    profileUrl: (u) => `https://t.me/${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://t.me/${username}`, { method: 'HEAD' })
        return {
          platform: 'Telegram',
          url: `https://t.me/${username}`,
          found: response.ok
        }
      } catch {
        return { platform: 'Telegram', url: `https://t.me/${username}`, found: false }
      }
    }
  },
  {
    name: 'Medium',
    url: 'https://medium.com',
    profileUrl: (u) => `https://medium.com/@${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://medium.com/@${username}`, { method: 'HEAD' })
        return {
          platform: 'Medium',
          url: `https://medium.com/@${username}`,
          found: response.ok
        }
      } catch {
        return { platform: 'Medium', url: `https://medium.com/@${username}`, found: false }
      }
    }
  },
  {
    name: 'Dev.to',
    url: 'https://dev.to',
    profileUrl: (u) => `https://dev.to/${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://dev.to/${username}`, { method: 'HEAD' })
        return {
          platform: 'Dev.to',
          url: `https://dev.to/${username}`,
          found: response.ok
        }
      } catch {
        return { platform: 'Dev.to', url: `https://dev.to/${username}`, found: false }
      }
    }
  },
  {
    name: 'HackerNews',
    url: 'https://news.ycombinator.com',
    profileUrl: (u) => `https://news.ycombinator.com/user?id=${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://hacker-news.firebaseio.com/v0/user/${username}.json`)
        if (response.ok) {
          const data = await response.json()
          return {
            platform: 'HackerNews',
            url: `https://news.ycombinator.com/user?id=${username}`,
            found: data !== null && data.id === username,
            displayName: data?.id,
            accountCreated: data?.created ? new Date(data.created * 1000).toISOString() : undefined
          }
        }
        return { platform: 'HackerNews', url: `https://news.ycombinator.com/user?id=${username}`, found: false }
      } catch {
        return { platform: 'HackerNews', url: `https://news.ycombinator.com/user?id=${username}`, found: false }
      }
    }
  },
  {
    name: 'Pinterest',
    url: 'https://pinterest.com',
    profileUrl: (u) => `https://pinterest.com/${u}`,
    checkExists: async (_client, username) => {
      try {
        const response = await fetch(`https://www.pinterest.com/${username}/`, { method: 'HEAD' })
        return {
          platform: 'Pinterest',
          url: `https://pinterest.com/${username}`,
          found: response.ok
        }
      } catch {
        return { platform: 'Pinterest', url: `https://pinterest.com/${username}`, found: false }
      }
    }
  },
  {
    name: 'Discord',
    url: 'https://discord.com',
    profileUrl: (u) => `https://discord.com/users/${u}`,
    checkExists: async (_client, username) => {
      return {
        platform: 'Discord',
        url: `https://discord.com/users/${username}`,
        found: false,
        displayName: undefined
      }
    }
  }
]

export class UsernameLookupScanner extends BaseScanner {
  public metadata: ScannerMetadata = {
    name: 'Username Lookup',
    description: 'Search for username across 10+ social platforms',
    scanType: 'username',
    sources: platforms.map((p) => p.name),
    requiresApiKey: false
  }

  public async execute(input: string): Promise<ScanResult> {
    const base = this.createBaseResult(input)
    const sources: SourceResult[] = []

    const cached = getCache(`username:${input}`)
    if (cached) {
      return cached as ScanResult
    }

    const results = await Promise.allSettled(
      platforms.map(async (platform) => {
        const profile = await platform.checkExists(httpClient, input)
        return {
          sourceName: platform.name,
          status: profile.found ? 'success' as const : ('error' as const),
          data: profile as unknown as Record<string, unknown>,
          latencyMs: 0
        }
      })
    )

    for (const result of results) {
      if (result.status === 'fulfilled') {
        sources.push(result.value)
      }
    }

    const foundCount = sources.filter((s) => s.status === 'success').length
    const confidence = Math.round((foundCount / platforms.length) * 100)

    const scanResult: ScanResult = {
      ...base,
      sources,
      crossVerified: foundCount > 1,
      confidence
    }

    setCache(`username:${input}`, scanResult, 1800)

    return scanResult
  }
}

export const usernameLookup = new UsernameLookupScanner().execute.bind(new UsernameLookupScanner())
