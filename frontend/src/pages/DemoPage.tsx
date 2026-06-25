import { BarChart3, BookOpen, CheckCircle2, Languages, MessageCircle, ShieldCheck, Sparkles, Target, Trophy } from 'lucide-react'

const skills = [
  ['Speaking', 78],
  ['Vocabulary', 84],
  ['Listening', 66],
  ['Grammar', 72],
]

const lessons = [
  ['A1 Greeting Loop', 'Completed', '+20 XP'],
  ['Polite Requests', 'Ready', '+15 XP'],
  ['Travel Basics', 'Locked next', '+30 XP'],
]

export default function DemoPage() {
  return (
    <main className="demo-world">
      <aside className="demo-rail">
        <div className="demo-brand"><span>LL</span><strong>LinguaLeap AI</strong><small>Read-only portfolio demo</small></div>
        <nav aria-label="Demo sections">
          <a href="#demo-dashboard"><Trophy /> Dashboard</a>
          <a href="#demo-lessons"><BookOpen /> Lessons</a>
          <a href="#demo-practice"><MessageCircle /> Practice</a>
          <a href="#demo-analytics"><BarChart3 /> Analytics</a>
        </nav>
        <p><ShieldCheck /> Static preview. No login, no account creation, no database writes.</p>
      </aside>

      <section className="demo-main">
        <header className="demo-hero" id="demo-dashboard">
          <div>
            <span>DEMO LEARNER</span>
            <h1>Explore the learner dashboard safely.</h1>
            <p>This preview shows the product flow without using a real account. It is built for portfolio review and does not save visitor activity.</p>
          </div>
          <div className="demo-score-card">
            <Trophy />
            <strong>1,240 XP</strong>
            <span>12 day streak</span>
          </div>
        </header>

        <section className="demo-grid">
          <article className="demo-card language-card">
            <span>Selected path</span>
            <h2>HI Hindi</h2>
            <p>Conversational practice with pronunciation, translation, memory review, and adaptive recommendations.</p>
            <div><Languages /> Beginner to A2 path</div>
          </article>
          <article className="demo-card">
            <span>Today</span>
            <h2>Polite Requests</h2>
            <p>Practice asking for water, directions, and help with phrase feedback and XP rewards.</p>
            <button type="button">Preview lesson</button>
          </article>
        </section>

        <section className="demo-card" id="demo-lessons">
          <div className="demo-section-title">
            <span>Lessons</span>
            <h2>Structured learning path</h2>
          </div>
          <div className="demo-lesson-list">
            {lessons.map(([title, status, xp]) => (
              <article key={title}>
                <CheckCircle2 />
                <div><h3>{title}</h3><p>{status}</p></div>
                <strong>{xp}</strong>
              </article>
            ))}
          </div>
        </section>

        <section className="demo-grid" id="demo-practice">
          <article className="demo-card chat-preview">
            <span>AI tutor</span>
            <h2>Practice conversation</h2>
            <div className="chat-line user">How do I ask for water politely?</div>
            <div className="chat-line tutor"><strong>मुझे पानी चाहिए।</strong><em>Mujhe paani chahiye.</em><p>This is a polite everyday request.</p></div>
          </article>
          <article className="demo-card">
            <span>Exercise</span>
            <h2>Translate the phrase</h2>
            <p>Choose the best translation for “I need water”.</p>
            <div className="choice-grid"><button>मुझे पानी चाहिए।</button><button>नमस्ते</button><button>धन्यवाद</button></div>
          </article>
        </section>

        <section className="demo-card" id="demo-analytics">
          <div className="demo-section-title">
            <span>Analytics</span>
            <h2>Progress snapshot</h2>
          </div>
          <div className="skill-bars">
            {skills.map(([skill, value]) => (
              <div key={skill}>
                <span>{skill}</span>
                <i><b style={{ width: `${value}%` }} /></i>
                <strong>{value}%</strong>
              </div>
            ))}
          </div>
          <p className="demo-note"><Sparkles /> In the real app these values come from learner activity. In this preview they are static sample values.</p>
        </section>

        <footer className="demo-footer">
          <Target /> Portfolio-safe demo mode. Visitors can explore the interface without touching production data.
        </footer>
      </section>
    </main>
  )
}
