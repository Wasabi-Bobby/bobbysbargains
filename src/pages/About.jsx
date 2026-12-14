import { Link } from 'react-router-dom'
import { ABOUT, SITE } from '../lib/siteContent'
import './InfoPages.css'

function About() {
    const [lede, ...rest] = ABOUT.intro

    return (
        <main id="main-content" className="info-page">
            <header className="info-page__header">
                <h1 className="info-page__title">About {SITE.name}</h1>
                <p className="info-page__lede">{lede}</p>
                {rest.map((paragraph, i) => (
                    <p key={i} className="info-page__text">{paragraph}</p>
                ))}
            </header>

            {ABOUT.story.length > 0 && (
                <section className="info-page__section" aria-labelledby="story-heading">
                    <h2 id="story-heading" className="info-page__subtitle">Our story</h2>
                    {ABOUT.story.map((paragraph, i) => (
                        <p key={i} className="info-page__text">{paragraph}</p>
                    ))}
                </section>
            )}

            <section className="info-page__section" aria-labelledby="how-heading">
                <h2 id="how-heading" className="info-page__subtitle">How it works</h2>
                <ul className="promise-list">
                    {ABOUT.promises.map((p) => (
                        <li key={p.title} className="promise-list__item">
                            <h3 className="promise-list__title">{p.title}</h3>
                            <p className="promise-list__text">{p.text}</p>
                        </li>
                    ))}
                </ul>
            </section>

            <div className="info-page__cta">
                <Link to="/" className="btn btn--primary">Browse what's for sale</Link>
                <Link to="/contact" className="btn btn--outline">Contact us</Link>
            </div>
        </main>
    )
}

export default About
