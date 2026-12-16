import Arm from '@/components/Arm'
import Loader from '@/components/Loader'
import CircuitBackground from '@/components/CircuitBackground'
import PowerOn from '@/components/PowerOn'
import Cursor from '@/components/Cursor'
import Glass from '@/components/Glass'
import {
  education,
  experience,
  featured,
  links,
  moreProjects,
  person,
  recognition,
  research,
  skills,
} from '@/content'

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

export default function Home() {
  return (
    <>
      <CircuitBackground />
      <Loader />
      <PowerOn />
      <Glass />
      <Cursor />
      <a className="skip" href="#work">
        Skip to work
      </a>

      <header className="top">
        <div className="top-bar wrap">
        <a href="#" className="mark" aria-label="Rajeet Ash, back to top">
          RA
        </a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#research">Research</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        </div>
      </header>

      <main>
        <section className="hero wrap" aria-labelledby="name">
          <div className="hero-text">
            <h1 id="name" data-enter="28">
              Rajeet
              <br />
              Ash
            </h1>
            <p className="headline" data-enter="14">
              {/* One part per line, so the wrap is the same with or without the web font. */}
              {person.headline.split(' · ').map((part) => (
                <span key={part} className="nb">
                  {part}
                </span>
              ))}
            </p>
            <p className="intro" data-enter="10">{person.intro}</p>
            <div className="actions" data-enter="8">
              <a className="btn" href={`mailto:${person.email}`}>
                Email me
              </a>
              <Ext href={links.github}>GitHub</Ext>
              <Ext href={links.linkedin}>LinkedIn</Ext>
            </div>
          </div>
          <Arm />
        </section>

        <section id="work" data-power className="wrap section" aria-labelledby="work-h">
          <h2 id="work-h">Selected work</h2>
          <div className="featured">
            {featured.map((p) => (
              <article key={p.name} className="feat" data-glass>
                <div className="feat-head">
                  <h3>{p.name}</h3>
                  <p className="kind">{p.kind}</p>
                </div>
                <div className="feat-body">
                  <p className="summary">{p.summary}</p>
                  <ul className="facts">
                    {p.facts.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <p className="stack">Built with {p.stack.join(', ')}</p>
                  <p className="feat-links">
                    {p.links.map((l) => (
                      <Ext key={l.href} href={l.href}>
                        {l.label}
                        <span className="sr"> for {p.name}</span>
                      </Ext>
                    ))}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <h3 className="sub">More projects</h3>
          <ul className="more">
            {moreProjects.map((p) => (
              <li key={p.name} data-glass>
                <Ext href={p.href}>{p.name}</Ext>
                <p>{p.what}</p>
                <p className="stack">{p.stack}</p>
              </li>
            ))}
          </ul>
          <p className="aside">
            The rest of my code is on <Ext href={links.github}>GitHub</Ext>.
          </p>
        </section>

        <section id="experience" data-power className="wrap section" aria-labelledby="exp-h">
          <h2 id="exp-h">Experience</h2>
          <ol className="timeline">
            {experience.map((r) => (
              <li key={r.org}>
                <p className="when">
                  {r.when}
                  {r.where ? `, ${r.where.toLowerCase()}` : ''}
                </p>
                <h3>
                  {r.title}
                  <span className="org">{r.org}</span>
                </h3>
                <ul>
                  {r.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section id="research" data-power className="wrap section split" aria-labelledby="res-h">
          <div>
            <h2 id="res-h">Research</h2>
            <article className="paper" data-glass>
              <h3>
                <Ext href={research.href}>{research.title}</Ext>
              </h3>
              <p className="venue">{research.venue}</p>
              <p>{research.authors}.</p>
              <p>{research.note}</p>
            </article>
          </div>
          <div>
            <h2>Recognition</h2>
            <ul className="plain">
              {recognition.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="about" data-power className="wrap section about" aria-labelledby="about-h">
          <div className="photo">
            {person.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={person.photo} alt="Rajeet Ash" width={320} height={320} />
            ) : (
              <div className="photo-slot" role="img" aria-label="Space for a photo of Rajeet Ash">
                <span aria-hidden="true">RA</span>
              </div>
            )}
          </div>
          <div>
            <h2 id="about-h">About</h2>
            <p className="lede">
              I&apos;m doing a {education.degree} at {education.school} ({education.campus}), {education.when}. I&apos;m based in{' '}
              {person.location}, and I speak {education.languages}.
            </p>
            <dl className="skills">
              {skills.map((s) => (
                <div key={s.area}>
                  <dt>{s.area}</dt>
                  <dd>{s.items}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="contact" data-power className="wrap section contact" aria-labelledby="contact-h">
          <h2 id="contact-h">Get in touch</h2>
          <p>Email is the quickest way to reach me.</p>
          <a className="email" href={`mailto:${person.email}`}>
            {person.email}
          </a>
          <ul className="socials">
            <li>
              <Ext href={links.github}>GitHub</Ext>
            </li>
            <li>
              <Ext href={links.linkedin}>LinkedIn</Ext>
            </li>
            <li>
              <Ext href={links.x}>X</Ext>
            </li>
            <li>
              <Ext href={links.medium}>Medium</Ext>
            </li>
            <li>
              <Ext href={links.orcid}>ORCID</Ext>
            </li>
          </ul>
        </section>
      </main>

      <footer className="wrap foot">
        <p>© 2026 Rajeet Ash</p>
      </footer>
    </>
  )
}
