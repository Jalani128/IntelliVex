import { useState } from 'react'
import { STUDIO_API } from '../hooks/useStudioCareers'

export default function ApplicationForm({ slug }) {
  const [state, setState] = useState('idle')
  const [message, setMessage] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setState('sending'); setMessage('')
    try {
      const response = await fetch(slug ? `${STUDIO_API}/studio/jobs/${encodeURIComponent(slug)}/applications` : `${STUDIO_API}/studio/applications`, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Unable to submit your application. Please try again.')
      form.reset(); setState('success'); setMessage('Your application has been submitted successfully.')
    } catch (error) { setState('error'); setMessage(error.message || 'Unable to submit your application. Please try again.') }
  }
  const input = 'mt-1.5 block w-full rounded-md border border-white/20 bg-[#06172b] px-3 py-2.5 font-lato text-base text-white outline-none transition-colors placeholder:text-white/35 focus:border-cyan focus:ring-2 focus:ring-cyan/20'
  const label = 'block min-w-0 font-lato text-sm font-bold text-white/85'
  return <section id="apply" className="container-studio scroll-mt-24 pb-24">
    <form onSubmit={submit} className="glass-card glass-card-cyan mx-auto max-w-2xl p-5 sm:p-7">
      <div className="border-b border-white/10 pb-5">
        <p className="font-display text-sm font-semibold tracking-[0.12em] text-cyan uppercase">Join the team</p>
        <h2 className="mt-2 font-display text-[24px] leading-tight font-semibold sm:text-[28px]">{slug ? 'Apply for this role' : 'Send us your CV'}</h2>
        <p className="mt-2 max-w-xl font-lato text-base leading-relaxed text-white/70">{slug ? 'Tell us a little about yourself and share your CV.' : 'No suitable opening? Share your CV for future opportunities.'}</p>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className={label}>Name <span className="text-cyan">*</span><input className={input} name="name" required maxLength={150} autoComplete="name" placeholder="Your full name" /></label>
        <label className={label}>Email <span className="text-cyan">*</span><input className={input} type="email" name="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" /></label>
        <label className={label}>Phone <span className="font-normal text-white/55">(optional)</span><input className={input} name="phone" type="tel" maxLength={30} autoComplete="tel" placeholder="Your phone number" /></label>
        <label className={label}>CV <span className="text-cyan">*</span><input className={`${input} cursor-pointer text-sm file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-cyan/15 file:px-3 file:py-1 file:font-lato file:text-sm file:font-bold file:text-cyan hover:file:bg-cyan/25`} name="cv" type="file" accept=".pdf,.doc,.docx" required aria-describedby="cv-help" /><span id="cv-help" className="mt-1 block font-normal text-white/55">PDF, DOC or DOCX · up to 5 MB</span></label>
      </div>
      <label className={`${label} mt-4`}>Message <span className="font-normal text-white/55">(optional)</span><textarea className={`${input} resize-y`} name="message" rows={3} maxLength={5000} placeholder="Anything else you'd like us to know?" /></label>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={state === 'sending'} className="rounded-lg bg-blue px-5 py-2.5 font-display text-sm font-semibold transition-colors hover:bg-[#0755da] disabled:opacity-50">{state === 'sending' ? 'Sending…' : 'Submit application'}</button>
        {message && <p role={state === 'error' ? 'alert' : 'status'} className={`font-lato text-base ${state === 'error' ? 'text-red-300' : 'text-cyan'}`}>{message}</p>}
      </div>
    </form>
  </section>
}
