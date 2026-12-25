export const cn = (...args: Array<string | boolean | undefined>): string => args.filter((item) => !!item).join(' ')

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://naufal-dzakiy.vercel.app').replace(/\/+$/, '')
