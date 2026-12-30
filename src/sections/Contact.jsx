import SectionBackdrop from '../components/SectionBackdrop'
import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { PROJECT, CONFIGS, whatsappLink } from '../data'
import SectionHeading from '../components/SectionHeading'
import { WhatsAppIcon, DownloadIcon, PhoneIcon } from '../components/Icons'

const OPTIONS = [...CONFIGS.map((c) => [c.id, c.title]), ['penthouse', 'Crown Penthouse'], ['undecided', 'Not sure yet']]

export default function Contact() {
  const pref = useStore((s) => s.prefConfig)
  const [form, setForm] = useState({ name: '', phone: '', email: '', config: '3bhk', date: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  useEffect(() => { if (pref) setForm((f) => ({ ...f, config: pref })) }, [pref])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const validate = () => {
    const e = {}
    if (form.name.trim().length < 2) e.name = 'Please enter your full name'
    if (!/^\+?[0-9\s-]{10,15}$/.test(form.phone.trim())) e.phone = 'Enter a valid mobile number'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address'
    setErrors(e)
    return Object.keys(e).length === 0
  }
  const configLabel = OPTIONS.find(([id]) => id === form.config)?.[1]

  const submit = (e) => {
    e.preventDefault()
    if (!validate()) return
    // DEMO: connect this to your CRM / email endpoint (e.g. fetch('/api/enquiry', { method: 'POST', body: JSON.stringify(form) }))
    setSent(true)
  }
  const waText = () => {
    const lines = [
      `Hello, I'm interested in ${PROJECT.fullName}.`,
      form.name && `Name: ${form.name}`,
      form.phone && `Mobile: ${form.phone}`,
      form.email && `Email: ${form.email}`,
      `Preferred: ${configLabel}`,
      form.date && `Visit date: ${form.date}`,
    ].filter(Boolean)
    return lines.join('\n')
  }

  return (
    <section id="contact" className="relative py-28 md:py-40">
      <SectionBackdrop />
      <div className="absolute inset-0 bg-gradient-to-b from-navy-950/88 via-navy-950/75 to-navy-950/92" />
      <div className="relative mx-auto grid max-w-[1400px] gap-14 px-5 md:px-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <SectionHeading eyebrow="Contact" lines={['Your Extraordinary', <span key="g" className="gold-italic">Address Awaits</span>]} intro="Arrange a private visit to the sales gallery and sample residence. Share your details and a relationship manager will be in touch to confirm." />
          <div className="pointer-events-auto mt-10 grid gap-3 sm:grid-cols-3" data-fade>
            <a href={`tel:${PROJECT.phone.replace(/\s/g, '')}`} className="gold-frame flex flex-col gap-3 rounded-2xl bg-navy-900/60 p-5 transition hover:bg-navy-800/70">
              <PhoneIcon className="h-5 w-5 text-gold" />
              <span className="text-[10px] tracking-[0.2em] text-ivory/50 uppercase">Call sales</span>
              <span className="text-sm text-ivory">{PROJECT.phone}</span>
            </a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-3 rounded-2xl border border-[#25d366]/30 bg-[#25d366]/[0.07] p-5 transition hover:bg-[#25d366]/15">
              <WhatsAppIcon className="h-5 w-5 text-[#4fe08a]" />
              <span className="text-[10px] tracking-[0.2em] text-ivory/50 uppercase">WhatsApp</span>
              <span className="text-sm text-ivory">Chat with us</span>
            </a>
            <a href={PROJECT.brochure} download="Aurelia-Brochure.pdf" className="gold-frame flex flex-col gap-3 rounded-2xl bg-navy-900/60 p-5 transition hover:bg-navy-800/70">
              <DownloadIcon className="h-5 w-5 text-gold" />
              <span className="text-[10px] tracking-[0.2em] text-ivory/50 uppercase">Brochure</span>
              <span className="text-sm text-ivory">PDF download</span>
            </a>
          </div>
          <div className="mt-10 space-y-4 text-sm" data-fade>
            {[['Sales Gallery', PROJECT.location], ['Email', PROJECT.email]].map(([k, v]) => (
              <div key={k} className="flex gap-6">
                <span className="w-28 shrink-0 text-[10px] tracking-[0.22em] text-gold uppercase">{k}</span>
                <span className="text-ivory/80">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div data-clip className="pointer-events-auto glass rounded-[28px] p-6 shadow-[0_40px_120px_-40px_rgba(0,0,0,.8)] md:p-10">
          {sent ? (
            <div className="py-12 text-center" role="status">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold">
                <svg width="26" height="20" viewBox="0 0 26 20" fill="none"><path d="M2 10l7 7L24 2" stroke="#d8b878" strokeWidth="2" /></svg>
              </div>
              <h3 className="h-card mt-6">Thank you, {form.name.split(' ')[0]}</h3>
              <p className="mx-auto mt-3 max-w-sm text-sm text-ivory/65">Your site visit request for the {configLabel} has been received{form.date ? ` for ${form.date}` : ''}. A relationship manager will contact you shortly to confirm.</p>
              <button className="btn-ghost mt-8" onClick={() => { setSent(false); setForm({ name: '', phone: '', email: '', config: form.config, date: '' }) }}>New enquiry</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5">
              <h3 className="h-card">Book a private visit</h3>
              {[
                ['name', 'Full name', 'text', 'name'],
                ['phone', 'Mobile number', 'tel', 'tel'],
                ['email', 'Email address', 'email', 'email'],
              ].map(([k, label, type, ac]) => (
                <label key={k} className="block">
                  <span className="mb-2 block text-[10px] tracking-[0.22em] text-ivory/55 uppercase">{label}</span>
                  <input className="field" type={type} autoComplete={ac} value={form[k]} onChange={set(k)} placeholder={label} aria-invalid={!!errors[k]} />
                  {errors[k] && <span className="mt-1.5 block text-xs text-[#f0a48a]">{errors[k]}</span>}
                </label>
              ))}
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[10px] tracking-[0.22em] text-ivory/55 uppercase">Preferred configuration</span>
                  <select className="field" value={form.config} onChange={set('config')}>
                    {OPTIONS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 block text-[10px] tracking-[0.22em] text-ivory/55 uppercase">Visit date (optional)</span>
                  <input className="field [color-scheme:dark]" type="date" value={form.date} onChange={set('date')} min={new Date().toLocaleDateString('en-CA')} />
                </label>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <button type="submit" className="btn-gold justify-center">Book a Private Visit</button>
                <a href={whatsappLink(waText())} target="_blank" rel="noopener noreferrer" className="btn-wa">
                  <WhatsAppIcon /> WhatsApp Enquiry
                </a>
              </div>
              <p className="text-[11px] text-ivory/40">By submitting you agree to be contacted about {PROJECT.fullName}. {PROJECT.rera}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
