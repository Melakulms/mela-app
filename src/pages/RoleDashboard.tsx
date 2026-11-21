import AICourseLessonReview from '../components/AICourseLessonReview'
import TeacherClassrooms from '../components/TeacherClassrooms'
import TeacherCredentialUpload from '../components/TeacherCredentialUpload'
import EducatorContentReview from '../components/EducatorContentReview'
import MentorLifecycle from '../components/MentorLifecycle'
import ParentLearnerProgress from '../components/ParentLearnerProgress'
import { lazy, Suspense, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { logoutUser } from '../lib/auth'

type Props = { role: 'parent' | 'teacher' | 'mentor' | 'partner'; fullName?: string | null }

type Summary = {
  title: string
  status: string
  stats: { label: string; value: string | number }[]
  details: string[]
}

async function loadRoleSummary(role: Props['role']): Promise<Summary> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Your session has expired. Please log in again.')
  const id = auth.user.id

  if (role === 'parent') {
    const { data, error } = await supabase.from('guardian_relationships')
      .select('id, learner_id, relationship, status, requested_at')
      .eq('guardian_user_id', id)
      .order('requested_at', { ascending: false })
    if (error) throw error
    const rows = data ?? []
    return {
      title: 'Parent & Guardian Dashboard',
      status: 'Connected to your learner relationships',
      stats: [
        { label: 'Learners', value: rows.length },
        { label: 'Verified', value: rows.filter((r) => r.status === 'verified').length },
        { label: 'Pending', value: rows.filter((r) => r.status === 'pending').length },
      ],
      details: rows.slice(0, 5).map((r) => `${r.relationship ?? 'Learner'} · ${r.status}`),
    }
  }

  if (role === 'teacher') {
    const [{ data: profile, error: profileError }, { data: classes, error: classError }] = await Promise.all([
      supabase.from('teacher_profiles').select('qualification, subjects_taught, grade_levels, institution, verification_status').eq('user_id', id).maybeSingle(),
      supabase.from('educator_classrooms').select('id, title, subject, stage_key, active').eq('educator_id', id).order('created_at', { ascending: false }),
    ])
    if (profileError) throw profileError
    if (classError) throw classError
    const rooms = classes ?? []
    return {
      title: 'Teacher Dashboard',
      status: profile?.verification_status ?? 'profile not completed',
      stats: [
        { label: 'Classes', value: rooms.length },
        { label: 'Active classes', value: rooms.filter((r) => r.active).length },
        { label: 'Subjects', value: profile?.subjects_taught?.length ?? 0 },
      ],
      details: rooms.slice(0, 5).map((r) => `${r.title} · ${r.subject ?? r.stage_key ?? 'Classroom'}`),
    }
  }

  if (role === 'partner') {
    const { data, error } = await supabase.from('sector_partner_members')
      .select('partner_organization_id, member_role, status').eq('user_id', id)
    if (error) throw error
    const memberships = data ?? []
    const active = memberships.filter(row => row.status === 'active' || row.status === 'approved')
    return {
      title: 'Institutional Partner Dashboard',
      status: active.length ? 'Active organization membership' : 'Awaiting approved organization membership',
      stats: [
        { label: 'My organizations', value: memberships.length },
        { label: 'Active memberships', value: active.length },
      ],
      details: memberships.map(row => `${row.member_role || 'Member'} · ${row.status}`),
    }
  }

  const [{ data: mentor, error: mentorError }, { data: requests, error: requestError }] = await Promise.all([
    supabase.from('mentor_profiles').select('headline, organization, years_experience, verified, active').eq('user_id', id).maybeSingle(),
    supabase.from('mentorship_requests').select('id, mentee_id, topic, status, created_at').eq('mentor_id', id).order('created_at', { ascending: false }),
  ])
  if (mentorError) throw mentorError
  if (requestError) throw requestError
  const rows = requests ?? []
  return {
    title: 'Mentor Dashboard',
    status: mentor?.verified ? (mentor.active ? 'Verified and active' : 'Verified but inactive') : 'Verification pending',
    stats: [
      { label: 'Requests', value: rows.length },
      { label: 'Pending', value: rows.filter((r) => r.status === 'pending').length },
      { label: 'Accepted', value: rows.filter((r) => r.status === 'accepted').length },
    ],
    details: rows.slice(0, 5).map((r) => `${r.topic ?? 'Mentorship request'} · ${r.status}`),
  }
}

function ParentActions({ onLinked }: { onLinked: () => void }) {
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [linked, setLinked] = useState(false)
  const [consents, setConsents] = useState(false)
  const [linkStatuses, setLinkStatuses] = useState<string[]>([])
  const [linkError, setLinkError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const {data:auth,error:authError} = await supabase.auth.getUser()
        if(authError || !auth.user) throw new Error('Please sign in again.')
        const {data,error:readError} = await supabase.from('guardian_relationships')
          .select('status').eq('guardian_user_id',auth.user.id)
        if(readError) throw readError
        if(active) {setLinkStatuses((data??[]).map(row=>String(row.status)));setLinkError('')}
      } catch(e){if(active)setLinkError(e instanceof Error?e.message:'Cannot load guardian status.')}
    })()
    return () => { active=false }
  },[revision])
  const redeem = async (event: React.FormEvent) => {
    event.preventDefault()
    if(!consents) {setError('Confirm that you wish to request a guardian connection.');return}
    setBusy(true); setError(''); setLinked(false)
    try {
      const { error } = await supabase.rpc('redeem_parent_link_invite_v36', { p_token: token.trim() })
      if (error) throw error
      setToken(''); setConsents(false); setLinked(true); setRevision(value=>value+1); onLinked()
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not submit the guardian link request.') }
    finally { setBusy(false) }
  }
  return <section><div className="section-heading"><h2>Request a guardian link</h2></div>
    <p className="muted">Ask your learner to generate a private one-time parent code in their MELA profile. Codes expire in 30 minutes. The code only submits a link request; an authorized safeguarding reviewer must independently verify the relationship before student records open.</p>
    {error && <div className="banner banner-error" role="alert">{error}</div>}
    {linkError && <div className="banner banner-error" role="alert">{linkError}</div>}
    {linked && <div className="banner banner-info" role="status">Link request submitted for independent verification. Learning progress remains private until approval.</div>}
    {linkStatuses.length>0 && <p role="status">Guardian links: {linkStatuses.filter(s=>s==='verified').length} verified, {linkStatuses.filter(s=>s==='pending').length} awaiting review, {linkStatuses.filter(s=>s==='rejected'||s==='revoked').length} rejected or revoked.</p>}
    <form onSubmit={redeem}><div className="field"><label htmlFor="learner-link-code">Learner link code</label>
      <input id="learner-link-code" value={token} onChange={e => setToken(e.target.value)} required minLength={64} maxLength={64} autoComplete="off" disabled={busy} />
    </div>
    <label htmlFor="guardian-link-consent"><input id="guardian-link-consent" type="checkbox" checked={consents} onChange={e=>setConsents(e.target.checked)} disabled={busy}/>{' '}I request a guardian connection to this learner. I understand independent verification is required and that a code alone does not verify my identity or grant access.</label>
    <button className="btn btn-primary" disabled={busy || !consents || token.trim().length!==64}>{busy ? 'Submitting…' : 'Request link review'}</button></form>
    <button className="btn btn-secondary" onClick={()=>setRevision(value=>value+1)} disabled={busy}>Check link status</button>
  </section>
}

const MentorshipAssignments = lazy(() => import('../components/MentorshipAssignments'))

export default function RoleDashboard({ role, fullName }: Props) {
  const [revision, setRevision] = useState(0)
  const [showAssignments,setShowAssignments]=useState(false)
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setError('')
    loadRoleSummary(role).then(data => { if (active) setSummary(data) }).catch(e => { if (active) setError(e.message ?? 'Could not load your dashboard.') })
    return () => { active = false }
  }, [role, revision])

  if (error) return <div className="dash-main"><div className="banner banner-error" role="alert">{error}</div><button className="btn btn-primary" onClick={() => setRevision(value => value + 1)}>Retry dashboard</button><button className="btn btn-secondary" onClick={() => logoutUser()}>Log out</button></div>
  if (!summary) return <div className="centered-loading">Loading your dashboard…</div>

  const teacherApproved = role === 'teacher' && ['approved', 'verified'].includes(summary.status.toLowerCase())
  const mentorApproved = role === 'mentor' && summary.status === 'Verified and active'

  return (
    <div className="dash-main">
      <div className="dash-greeting">
        <h1>{summary.title}</h1>
        <p className="muted">Welcome, {fullName ?? 'there'}. {summary.status}.</p>
      </div>
      <div className="stat-strip">
        {summary.stats.map((s) => <div key={s.label}><span className="stat-value">{s.value}</span><span className="stat-label">{s.label}</span></div>)}
      </div>
      <div className="section-heading"><h2>Recent activity</h2></div>
      {summary.details.length === 0
        ? <div className="empty-panel">No activity yet. Complete your profile or start using your MELA tools.</div>
        : <div className="list-panel">{summary.details.map((d, i) => <div className="list-row" key={i}><span className="list-row-title">{d}</span></div>)}</div>}
      {role === 'teacher' && <TeacherCredentialUpload />}
      {role === 'teacher' && !teacherApproved && <div className="banner banner-info" role="status">Teacher verification is pending. Your profile is registered, but classroom management and question review will open only after MELA independently approves your qualifications and teaching subjects. Check back for updates.</div>}
      {teacherApproved && <TeacherClassrooms onChanged={() => setRevision(value => value + 1)} />}
      {teacherApproved && <EducatorContentReview />}
      {teacherApproved && <AICourseLessonReview />}
      {role === 'mentor' && !mentorApproved && <div className="banner banner-info" role="status">Your mentorship tools require independent mentor verification and an active profile. You can review your account status while awaiting approval.</div>}
      {mentorApproved && <MentorLifecycle onChanged={() => setRevision(value => value + 1)} />}
      {mentorApproved && <section aria-label="Mentor assignment entry">
        <button type="button" className="btn btn-secondary" onClick={()=>setShowAssignments(value=>!value)}>
          {showAssignments?'Close assignments':'Open mentor assignments and feedback'}
        </button>
        {showAssignments&&<Suspense fallback={<p role="status">Opening assignments…</p>}><MentorshipAssignments role="mentor" /></Suspense>}
      </section>}
      {role === 'partner' && <div className="banner banner-info" role="status">Partner programs, scholarships and reports require approved institutional membership and server-side permissions. This view shows only your own membership status.</div>}
      {role === 'parent' && <ParentLearnerProgress />}
      {role === 'parent' && <ParentActions onLinked={() => setRevision(value => value + 1)} />}
      <button className="btn btn-secondary" onClick={() => logoutUser()}>Log out</button>
    </div>
  )
}
