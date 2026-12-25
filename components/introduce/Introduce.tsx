import React, { useEffect, useMemo } from 'react'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'

import { Icon, IconTypes } from '@/components'
import avatarPic from '@/public/avatar.webp'
import { update } from '@/update'
import { useSiteData } from '@/utils'
import { formatDate } from '@/utils/date'

import { findEarliestDate } from './utils'

import styles from './styles.module.sass'

const HeroScene = dynamic(() => import('@/components/hero-scene/HeroScene'), {
    ssr: false
})

const divisor = 1000 * 60 * 60 * 24 * 365.2421897

interface HeroVisualColumnProps {
    name?: string
}

const HeroVisualColumn: React.FC<HeroVisualColumnProps> = ({ name }) => (
    <div className={styles.avatarWrapper}>
        <div className={styles.visualCard}>
            <div className={styles.sceneCanvas}>
                <HeroScene />
            </div>

            <div className={styles.identityDock}>
                <div className={styles.dockAvatar}>
                    <Image
                        src={avatarPic}
                        width={64}
                        height={64}
                        style={{ objectFit: 'cover' }}
                        alt={`Hi I'm - ${name ?? 'Muhammad Naufal Dzakiy'} - Portrait`}
                        priority
                    />
                </div>
                <div className={styles.dockMeta}>
                    <span className={styles.dockTag}>{'SYS.CORE // 3D INTERACTIVE'}</span>
                    <span className={styles.dockName}>{name ?? 'Muhammad Naufal Dzakiy'}</span>
                </div>
            </div>
        </div>
    </div>
)

export const Introduce: React.FC = () => {
    const data = useSiteData()

    const [myExp, setMyExp] = React.useState<string>('000')

    const expTime = useMemo(() => {
        const firstDate = data?.experience?.[0]?.period ? findEarliestDate(data.experience) : null

        return new Date(firstDate ?? '2024-09-01T00:00:00').getTime()
    }, [data?.experience])

    const dateUpdate = formatDate(update, 'dddd, MMM D, YYYY')

    const tick = () => {
        setMyExp(((Date.now() - expTime) / divisor).toFixed(9))
    }

    useEffect(() => {
        const timer = setInterval(() => tick(), 100)

        return () => clearInterval(timer)
    }, [expTime])

    return (
        <section className={styles.introduceSection}>
            <HeroVisualColumn name={data?.biography?.name} />

            <div className={styles.infoContainer}>
                <div className={styles.header}>
                    <div className={styles.title}>
                        <h1>
                            {"Hi I'm - "}
                            {/* eslint-disable-next-line react/jsx-max-depth */}
                            <span>{data?.biography?.name}</span>
                        </h1>

                        <div className={styles.links}>
                            {data?.contactLinks?.map((item) => (
                                <Link
                                    key={`link-${String(item.link)}`}
                                    href={item.link}
                                    title={item.label}
                                    aria-label={item.label}
                                    target={item.link.startsWith('mailto:') ? undefined : '_blank'}
                                    rel={item.link.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                                    className={styles.link}
                                >
                                    <Icon name={item.icon as IconTypes} />
                                </Link>
                            ))}
                        </div>
                    </div>
                    <h3 className={styles.subTitle}>{data?.biography?.title}</h3>
                    {data?.biography?.availableForWork && (
                        <div
                            className={styles.openToWork}
                            title={'Open to new opportunities'}
                        >
                            <span
                                className={styles.openToWorkDot}
                                aria-hidden={'true'}
                            />
                            {'Open to opportunities'}
                        </div>
                    )}
                </div>

                {/* Live counter pills */}
                <div className={styles.counterPills}>
                    <div className={styles.pill}>
                        <span className={styles.pillValue}>{myExp}</span>
                        <span className={styles.pillLabel}>{'Experience'}</span>
                    </div>
                    <div className={styles.pill}>
                        <span className={styles.pillValue}>{data?.projects?.length ?? 0}</span>
                        <span className={styles.pillLabel}>{'Projects'}</span>
                    </div>
                </div>

                {/* Location / Timezone / Updated */}
                <ul className={styles.factsList}>
                    {[
                        { title: 'Location', value: data?.biography?.location },
                        { title: 'Timezone', value: data?.biography?.timezone },
                        { title: 'Updated', value: dateUpdate }
                    ].map(({ title, value }) => (
                        <li key={`fact-${title}`}>
                            <div className={styles.key}>{title}</div>
                            <div className={styles.value}>{value}</div>
                        </li>
                    ))}
                </ul>

                <div className={styles.description}>
                    <p>
                        {'I build practical '}
                        <b>{'full-stack web applications'}</b>
                        {', '}
                        <b>{'IoT telemetry systems'}</b>
                        {', and '}
                        <b>{'AI-powered developer tools'}</b>
                        {
                            ' — taking products from normalized database architecture and embedded firmware to responsive production interfaces.'
                        }
                    </p>
                    <p>
                        {
                            'Informatics Engineering undergraduate at STMIK Kaputama, Google Student Ambassador (Batch 2, 2026–2027), and Developer Division contributor at Forum Programmer Kaputama (FPK Gen 3).'
                        }
                    </p>
                </div>

                {/* CTA buttons */}
                <div className={styles.ctaGroup}>
                    <a
                        href={'#projects'}
                        className={styles.ctaPrimary}
                    >
                        {'View My Work'}
                    </a>
                    <a
                        href={'/'}
                        className={styles.ctaSecondary}
                        onClick={(event) => {
                            event.preventDefault()
                            window.print()
                        }}
                    >
                        {'Download CV'}
                    </a>
                    <a
                        href={'#contact'}
                        className={styles.ctaTertiary}
                    >
                        {'Contact Me'}
                    </a>
                </div>
            </div>
        </section>
    )
}
