import { useEffect, useState } from 'react'
import { AlertTriangle, Download, FlaskConical, RefreshCw, UserPlus } from 'lucide-react'

import { ErrorNote, Loading } from '../../components/ui'
import {
  activateExperiment, createExperiment, errorMessage, fetchExperiments, fetchProviderUsage, fetchResearch,
  fetchResearchQuality, inviteResearcher, researchExportUrl,
} from '../../lib/api'

export default function Research() {
  const [data, setData] = useState<any>(null)
  const [quality, setQuality] = useState<any>(null)
  const [usage, setUsage] = useState<any>(null)
  const [experiments, setExperiments] = useState<any[]>([])
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteResult, setInviteResult] = useState('')
  const [experimentForm, setExperimentForm] = useState({ name: '', hypothesis: '' })
  const [error, setError] = useState('')
  const loadAdvanced = async (activeFilters = filters) => {
    const [qualityData, usageData, experimentData] = await Promise.all([
      fetchResearchQuality(activeFilters), fetchProviderUsage(), fetchExperiments(),
    ])
    setQuality(qualityData); setUsage(usageData); setExperiments(experimentData)
  }
  useEffect(() => {
    Promise.all([fetchResearch().then(setData), loadAdvanced({})]).catch((err) => setError(errorMessage(err)))
  }, [])
  if (error) return <ErrorNote message={error} />
  if (!data) return <Loading label="Loading research data" />
  const download = async () => {
    const response = await fetch(researchExportUrl, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
    const blob = await response.blob(); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'lingualeap-research.csv'; link.click(); URL.revokeObjectURL(url)
  }
  return (
    <div className="research-page">
      <div className="research-title"><div><span>RESEARCH MODE</span><h2>Aggregated learning analytics</h2></div><button onClick={download}><Download /> Export CSV</button></div>
      <div className="data-quality-note"><strong>Dataset labeling:</strong> {data.data_source.observed} observed interactions and {data.data_source.simulated} simulated demo interactions. Simulated records are labeled in exports and are not evidence of validated effectiveness.</div>
      {quality?.warnings?.length ? <div className="research-warning"><AlertTriangle /> <div><strong>Data quality warnings</strong>{quality.warnings.map((warning: string) => <p key={warning}>{warning}</p>)}</div></div> : null}
      <section className="content-card research-filter-card"><span>ANALYSIS FILTERS</span><h2>Define the comparison slice</h2>
        <div className="filter-grid">
          <select value={filters.language || ''} onChange={(event) => setFilters({ ...filters, language: event.target.value })}><option value="">All languages</option><option value="hi">Hindi</option><option value="de">German</option><option value="ja">Japanese</option></select>
          <select value={filters.proficiency || ''} onChange={(event) => setFilters({ ...filters, proficiency: event.target.value })}><option value="">All proficiency</option><option>beginner</option><option>intermediate</option><option>advanced</option></select>
          <select value={filters.skill || ''} onChange={(event) => setFilters({ ...filters, skill: event.target.value })}><option value="">All skills</option><option>vocabulary</option><option>grammar</option><option>listening</option><option>speaking</option><option>writing</option></select>
          <select value={filters.experiment_group || ''} onChange={(event) => setFilters({ ...filters, experiment_group: event.target.value })}><option value="">All groups</option><option value="llm_tutor">LLM tutor</option><option value="structured_baseline">Structured baseline</option></select>
          <button onClick={() => loadAdvanced(filters)}><RefreshCw /> Apply filters</button>
        </div>
      </section>
      <div className="metric-grid">{Object.entries(data.summary).map(([key, value]) => <article className="metric-card" key={key}><span>{key.split('_').join(' ')}</span><strong>{String(value)}</strong><p>Aggregated platform metric</p></article>)}</div>
      {quality ? <div className="research-comparisons">
        <section className="content-card research-group"><span>INFERENCE READINESS</span><h2>Uncertainty and effect size</h2>
          {Object.entries(quality.groups).map(([key, group]: any) => <article key={key}><h3>{key.replace('_', ' ')}</h3><small>n = {group.n}</small><div><b>MEAN {group.mean ?? 'N/A'}</b><b>95% CI {group.confidence_interval_95?.join(' to ') || 'insufficient n'}</b></div></article>)}
          <p>Effect size (Cohen's d): <strong>{quality.effect_size_cohens_d ?? 'insufficient data'}</strong></p>
        </section>
        <section className="content-card research-group"><span>COMPLETION FUNNEL</span><h2>Participation integrity</h2>
          {Object.entries(quality.completion_funnel).map(([key, value]) => <article key={key}><h3>{key.split('_').join(' ')}</h3><strong>{String(value)}</strong></article>)}
          <p>Attrition: {quality.attrition_rate}% · Data completeness: {quality.data_completeness}%</p>
        </section>
      </div> : null}
      <div className="research-comparisons">
        <ResearchGroup title="Experimental Comparison" subtitle="LLM vs Structured Baseline" rows={data.experimental} />
        <ResearchGroup title="Delivery Comparison" subtitle="Text vs Multimodal" rows={data.delivery} />
      </div>
      <div className="data-quality-note"><strong>Simulated demonstration only:</strong> The following groups illustrate the dashboard when no adequately sized observed study exists. They are not research findings.</div>
      <div className="research-comparisons">
        <ResearchGroup title="Simulated Demo" subtitle="LLM vs Structured Baseline" rows={data.simulated_demo.experimental} />
        <ResearchGroup title="Simulated Demo" subtitle="Text vs Multimodal" rows={data.simulated_demo.delivery} />
      </div>
      <section className="content-card moderator-card"><span>MODERATOR DISTRIBUTION</span><h2>Language context</h2><div>{data.moderators.language_distribution.map((item: any) => <p key={item.language}><strong>{item.language}</strong><i><b style={{ width: `${Math.min(item.count * 12, 100)}%` }} /></i><span>{item.count} interactions</span></p>)}</div></section>
      <div className="research-comparisons">
        <section className="content-card research-admin"><span>EXPERIMENT LIFECYCLE</span><h2>Version and freeze protocols</h2>
          <input value={experimentForm.name} onChange={(event) => setExperimentForm({ ...experimentForm, name: event.target.value })} placeholder="Experiment name" />
          <textarea value={experimentForm.hypothesis} onChange={(event) => setExperimentForm({ ...experimentForm, hypothesis: event.target.value })} placeholder="Predeclared hypothesis" />
          <button onClick={async () => { await createExperiment(experimentForm); setExperimentForm({ name: '', hypothesis: '' }); await loadAdvanced() }}><FlaskConical /> Create draft</button>
          {experiments.map((experiment) => <article key={experiment.id}><div><strong>{experiment.name} v{experiment.version}</strong><small>{experiment.status} · {experiment.enrollment_count} enrolled</small></div>{experiment.status === 'draft' ? <button onClick={async () => { await activateExperiment(experiment.id); await loadAdvanced() }}>Freeze and activate</button> : null}</article>)}
        </section>
        <section className="content-card research-admin"><span>RESEARCHER ACCESS</span><h2>Issue an invitation</h2>
          <p>Invitations replace shared researcher passwords and expire automatically.</p>
          <input type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="researcher@example.edu" />
          <button onClick={async () => { const result = await inviteResearcher(inviteEmail); setInviteResult(result.invitation_token || 'Invitation issued through configured email delivery.'); setInviteEmail('') }}><UserPlus /> Invite researcher</button>
          {inviteResult ? <div className="inline-notice">{inviteResult}</div> : null}
          <h3>AI operations</h3>
          <p>{usage?.requests || 0} requests · {usage?.failed_requests || 0} failed · {usage?.prompt_tokens || 0} input tokens · estimated ${usage?.estimated_cost_usd || 0}</p>
        </section>
      </div>
    </div>
  )
}

function ResearchGroup({ title, subtitle, rows }: any) {
  return <section className="content-card research-group"><span>{title}</span><h2>{subtitle}</h2>{Object.entries(rows).map(([key, values]: any) => <article key={key}><h3>{key.split('_').join(' ')}</h3><small>n = {values.n}</small><div><b>{values.mean_score}% MEAN SCORE</b><b>{values.accuracy}% CORRECT</b><b>{values.mean_engagement_seconds}s ENGAGEMENT</b><b>{values.mean_learning_gain} GAIN</b></div></article>)}</section>
}
