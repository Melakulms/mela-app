import { useState } from 'react'
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, ShieldCheck, X } from 'lucide-react'

const steps = [
  {
    title: 'Choose how to begin',
    amharic: 'መጀመሪያ የሚፈልጉትን ይምረጡ',
    description: 'You can explore the free study library without an account, or create a MELA account to use account features and save eligible progress.',
    bullets: [
      'Open free study library: try free maths practice and read the AI Foundations Handbook.',
      'The handbook is a draft awaiting teacher review.',
      'Public resources do not save progress to an account.',
      'To register, continue with the form below.',
    ],
  },
  {
    title: 'Enter your name and username',
    amharic: 'ስምዎን እና የተጠቃሚ ስምዎን ያስገቡ',
    description: 'Enter your full name, then choose a username that will identify your MELA account.',
    bullets: [
      'Username must be 3–32 characters.',
      'Use lowercase or uppercase Latin letters, numbers, periods, hyphens or underscores.',
      'Example: Abebe_2026',
      'A referral code is optional. An invitation link may fill it automatically.',
    ],
  },
  {
    title: 'Choose your account type',
    amharic: 'የመለያ አይነትዎን ይምረጡ',
    description: 'Choose the role that best describes how you will use MELA.',
    bullets: [
      'Student / learner',
      'Parent / family or guardian',
      'Teacher / educator',
      'Employer / organization',
      'Your Telegram code or administrator invitation must match this choice. Teacher and employer privileges require separate professional verification.',
    ],
  },
  {
    title: 'Get a private Telegram code',
    amharic: 'የቴሌግራም ኮድ ያግኙ',
    description: 'For email-free registration, use the official MELA bot after entering a valid username and account type.',
    bullets: [
      'Tap “Get Telegram verification code” or open @Mela_edu_bot.',
      'Tap Start. If asked, send the username and account type shown by the form.',
      'Copy the private one-time code the bot sends you.',
      'The code expires after 10 minutes and can be used once.',
      'No Telegram? Ask an authorized MELA administrator for an invitation code.',
    ],
    note: 'Telegram verifies control of the bot invitation only. It does not verify your email, phone ownership or legal identity. Never send your password or recovery code to the bot.',
  },
  {
    title: 'Enter your invitation code',
    amharic: 'የግብዣ ኮድዎን ያስገቡ',
    description: 'Return to the MELA registration form and paste the code into the MELA invitation code field.',
    bullets: [
      'Use the Telegram code or an administrator-issued invitation.',
      'Check that the username and account type match the details used to request the code.',
      'Do not share the code with another person.',
      'A referral code and a registration verification code are different things.',
    ],
  },
  {
    title: 'Create a password and select your age group',
    amharic: 'የይለፍ ቃል ይፍጠሩ እና የዕድሜ ቡድን ይምረጡ',
    description: 'Create a strong password and enter it again to confirm. Then choose the required age group.',
    bullets: [
      'Password must contain at least 12 characters.',
      'Include an uppercase Latin letter, a lowercase Latin letter and a number.',
      'Enter exactly the same password in both password fields.',
      'You do not need to disclose your exact date of birth on this page.',
      'Minors may need guardian consent before protected features become available.',
    ],
  },
  {
    title: 'Review the terms and create your account',
    amharic: 'ውሎችን ያንብቡ እና መለያዎን ይፍጠሩ',
    description: 'Read the registration terms and privacy summary before submitting your registration.',
    bullets: [
      'Accept the Terms of Service (required).',
      'Accept the Privacy Notice (required).',
      'Marketing consent is separate and is not offered to people under 18.',
      'Check your details, then tap “Create MELA account”.',
      'If a message appears, follow it and correct any missing or invalid information.',
    ],
    note: 'The displayed policy record is dated 2026-08-14. The 20-point user protection plan is a working draft, not a final legally approved policy.',
  },
  {
    title: 'After your account is created',
    amharic: 'መለያዎ ከተፈጠረ በኋላ',
    description: 'Complete the next steps shown by MELA. Some features have additional safety or approval requirements.',
    bullets: [
      'Save the recovery code shown after successful registration in a safe place. Do not send it to Telegram or anyone else.',
      'Sign in using your new account details.',
      'Students must complete their education profile and select the correct grade or education level.',
      'Guardian consent and professional verification are separate checks for protected features.',
      'Telegram verification alone does not unlock every protected feature.',
    ],
  },
]

export default function RegistrationGuide() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const current = steps[step]

  return (
    <section className="registration-guide" aria-label="MELA registration guide">
      {!open ? (
        <button className="registration-guide-launch" type="button" onClick={() => setOpen(true)} aria-expanded="false">
          <span className="registration-guide-launch-icon"><BookOpen size={21} /></span>
          <span className="registration-guide-launch-copy">
            <strong>Need help registering?</strong>
            <small>Open the step-by-step guide · 8 simple steps</small>
            <small lang="am">የምዝገባ መመሪያውን ይመልከቱ</small>
          </span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      ) : (
        <div className="registration-guide-panel">
          <div className="registration-guide-heading">
            <div>
              <span className="registration-guide-kicker"><CircleHelp size={15} /> REGISTRATION HELP</span>
              <h2>How to join MELA</h2>
              <p>Follow each step. Your registration form stays below.</p>
            </div>
            <button className="registration-guide-close" type="button" onClick={() => setOpen(false)} aria-label="Close registration guide"><X size={20} /></button>
          </div>
          <div className="registration-guide-progress" aria-label={`Step ${step + 1} of ${steps.length}`}>
            <div className="registration-guide-progress-meta"><span>STEP {step + 1} OF {steps.length}</span><strong>{Math.round(((step + 1) / steps.length) * 100)}%</strong></div>
            <div className="registration-guide-progress-track"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
          </div>
          <div className="registration-guide-step">
            <div className="registration-guide-step-number">{String(step + 1).padStart(2, '0')}</div>
            <div className="registration-guide-step-content">
              <h3>{current.title}</h3>
              <p className="registration-guide-amharic" lang="am">{current.amharic}</p>
              <p>{current.description}</p>
              <ul>{current.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
              {current.note && <div className="registration-guide-note"><ShieldCheck size={18} /><p>{current.note}</p></div>}
            </div>
          </div>
          <div className="registration-guide-step-dots" aria-label="Choose a guide step">
            {steps.map((item, index) => (
              <button key={item.title} type="button" className={index === step ? 'active' : index < step ? 'complete' : ''} onClick={() => setStep(index)} aria-label={`Go to step ${index + 1}: ${item.title}`} aria-current={index === step ? 'step' : undefined}>
                {index < step ? <CheckCircle2 size={14} /> : index + 1}
              </button>
            ))}
          </div>
          <div className="registration-guide-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setStep(value => Math.max(0, value - 1))} disabled={step === 0}><ChevronLeft size={17} /> Previous</button>
            {step < steps.length - 1
              ? <button type="button" className="btn btn-primary" onClick={() => setStep(value => Math.min(steps.length - 1, value + 1))}>Next step <ChevronRight size={17} /></button>
              : <button type="button" className="btn btn-primary" onClick={() => { setOpen(false); setStep(0) }}>Close guide <CheckCircle2 size={17} /></button>}
          </div>
        </div>
      )}
    </section>
  )
}
