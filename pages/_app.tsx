import React, { useEffect } from 'react'

import { AppProps, NextWebVitalsMetric } from 'next/app'
import dynamic from 'next/dynamic'
import { Inter, JetBrains_Mono } from 'next/font/google'
import Head from 'next/head'
import { useRouter } from 'next/router'

import { Footer, Header, PrintResume } from '@/components'
import { DataProvider, ThemeProvider } from '@/utils'

import '@/styles/theme.css'
import '@/styles/globals.sass'

const inter = Inter({
    display: 'swap',
    subsets: ['latin'],
    variable: '--font-inter',
    weight: ['400', '500', '600', '700']
})

const jetbrainsMono = JetBrains_Mono({
    display: 'swap',
    subsets: ['latin'],
    variable: '--font-jetbrains-mono',
    weight: ['400', '500', '600', '700']
})

const ThreeBackground = dynamic(() => import('@/components/three-background/ThreeBackground'), {
    ssr: false
})

const App = ({ Component, pageProps }: AppProps) => {
    const router = useRouter()
    const is404 = router.pathname === '/404'

    useEffect(() => {
        document.documentElement.classList.add(inter.variable, jetbrainsMono.variable)

        return () => {
            document.documentElement.classList.remove(inter.variable, jetbrainsMono.variable)
        }
    }, [])

    return (
        <div className={`${inter.variable} ${jetbrainsMono.variable}`}>
            <Head>
                <meta
                    name={'mobile-web-app-capable'}
                    content={'yes'}
                />
                <meta
                    name={'viewport'}
                    content={'width=device-width, initial-scale=1, shrink-to-fit=no'}
                />
                <meta
                    name={'apple-mobile-web-app-status-bar-style'}
                    content={'black-translucent'}
                />
                <meta
                    key={'theme-color-dark'}
                    name={'theme-color'}
                    content={'#050a18'}
                    media={'(prefers-color-scheme: dark)'}
                />
                <meta
                    key={'theme-color-light'}
                    name={'theme-color'}
                    content={'#eaf2fd'}
                    media={'(prefers-color-scheme: light)'}
                />
                <link
                    rel={'apple-touch-icon'}
                    sizes={'180x180'}
                    href={'/apple-touch-icon.png'}
                />
                <link
                    rel={'icon'}
                    type={'image/png'}
                    sizes={'32x32'}
                    href={'/favicon-32x32.png'}
                />
                <link
                    rel={'icon'}
                    type={'image/png'}
                    sizes={'16x16'}
                    href={'/favicon-16x16.png'}
                />
                <link
                    rel={'icon'}
                    href={'/favicon.ico'}
                    type={'image/x-icon'}
                />
                <link
                    rel={'manifest'}
                    href={'/site.webmanifest'}
                />
            </Head>

            <ThreeBackground />

            <ThemeProvider>
                <DataProvider>
                    <a
                        href={'#main-content'}
                        className={'skipLink'}
                    >
                        {'Skip to main content'}
                    </a>

                    {!is404 && <Header />}

                    <main id={'main-content'}>
                        <Component {...pageProps} />
                    </main>

                    {!is404 && <PrintResume />}
                    {!is404 && <Footer />}
                </DataProvider>
            </ThemeProvider>
        </div>
    )
}

export function reportWebVitals(metric: NextWebVitalsMetric) {
    if (process.env.NODE_ENV === 'production') {
        // eslint-disable-next-line no-console
        console.log(metric)
    }
}

export default App
