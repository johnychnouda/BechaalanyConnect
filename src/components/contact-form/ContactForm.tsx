import React, { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useRouter } from 'next/router'
import CustomDropdown from '@/components/ui/custom-dropdown'
import { Button, FormField } from '@/components/ui/primitives'
import { submitContactForm } from '@/services/api.service'
import type { ContactUsDataType } from '@/types/ContactPageData.type'
import { toMessage } from '@/utils/error-message'
import { foldDigits } from '@/utils/lebanese-phone'

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

/** A phone number however people write it: "03 123 456", "+961-3-123456", "(961) 3 123456", Arabic digits. */
const isPhoneNumber = (value: string) =>
  /^(\+|00)?\d{7,15}$/.test(foldDigits(value).replace(/[\s().\-/]/g, ''))

const fieldClasses =
  'w-full min-h-[44px] rounded-lg border border-gray-500 dark:border-gray-400 aria-[invalid=true]:border-red-600 dark:aria-[invalid=true]:border-red-400 bg-white dark:bg-[#181818] px-4 py-3 text-start text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-700 dark:focus:ring-gray-200'

export default function ContactForm({ contactUsData }: { contactUsData: ContactUsDataType | null }) {
  const { locale } = useRouter()
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en)
  const labels = contactUsData?.contact_page_setting
  const subjects = contactUsData?.contact_form_subjects ?? []

  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ContactFormData>({
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
    mode: 'onBlur',
  })
  const [sent, setSent] = useState(false)
  const [sendError, setSendError] = useState('')
  const sentRef = useRef<HTMLDivElement>(null)

  // The form is replaced by the message, so the focus would otherwise fall back to the page.
  useEffect(() => {
    if (sent) sentRef.current?.focus()
  }, [sent])

  const onSubmit = async (data: ContactFormData) => {
    setSendError('')
    try {
      await submitContactForm({ ...data, lang: locale || 'en' })
      reset()
      setSent(true)
    } catch (error) {
      setSendError(toMessage(error, locale))
    }
  }

  if (sent) {
    return (
      <div
        ref={sentRef}
        tabIndex={-1}
        role="status"
        className="flex flex-col items-start gap-3 rounded-lg border border-green-600 dark:border-green-500 bg-green-50 dark:bg-green-900/20 p-4 text-green-800 dark:text-green-200 focus:outline-none"
      >
        <p className="font-semibold">{t('Your message is sent.', 'تم إرسال رسالتك.')}</p>
        <p className="text-sm">
          {t('We will reply to the email address you gave us.', 'سنرد على البريد الإلكتروني الذي أدخلته.')}
        </p>
        <Button variant="outline" onClick={() => setSent(false)}>
          {t('Send another message', 'إرسال رسالة أخرى')}
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label={labels?.name_label || t('Name', 'الاسم')} error={errors.name?.message}>
        <input
          type="text"
          autoComplete="name"
          className={fieldClasses}
          {...register('name', { required: t('Name is required.', 'الاسم مطلوب.') })}
        />
      </FormField>

      <FormField label={labels?.email_label || t('Email', 'البريد الإلكتروني')} error={errors.email?.message}>
        <input
          type="email"
          autoComplete="email"
          className={fieldClasses}
          {...register('email', {
            required: t('Email is required.', 'البريد الإلكتروني مطلوب.'),
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: t('Please enter a valid email address.', 'يرجى إدخال بريد إلكتروني صالح.'),
            },
          })}
        />
      </FormField>

      <FormField label={labels?.phone_label || t('Phone', 'الهاتف')} error={errors.phone?.message}>
        <input
          type="tel"
          autoComplete="tel"
          className={fieldClasses}
          {...register('phone', {
            required: t('Phone number is required.', 'رقم الهاتف مطلوب.'),
            validate: value => isPhoneNumber(value) || t('Please enter a valid phone number.', 'يرجى إدخال رقم هاتف صالح.'),
          })}
        />
      </FormField>

      <Controller
        name="subject"
        control={control}
        rules={{ required: t('Please choose a subject.', 'يرجى اختيار موضوع.') }}
        render={({ field }) => (
          <CustomDropdown
            ref={field.ref}
            shape="box"
            label={labels?.subject_label || t('Subject', 'الموضوع')}
            placeholder={t('Choose a subject', 'اختر الموضوع')}
            options={subjects.map(({ title }) => ({ value: title, label: title }))}
            value={field.value}
            onChange={field.onChange}
            error={errors.subject?.message}
          />
        )}
      />

      <FormField label={labels?.message_label || t('Message', 'الرسالة')} error={errors.message?.message}>
        <textarea
          rows={6}
          maxLength={5000}
          className={fieldClasses}
          {...register('message', {
            required: t('Message is required.', 'الرسالة مطلوبة.'),
            minLength: {
              value: 8,
              message: t('Write at least 8 characters.', 'اكتب 8 أحرف على الأقل.'),
            },
          })}
        />
      </FormField>

      {sendError && (
        <p role="alert" className="text-sm font-semibold text-red-600 dark:text-red-400">{sendError}</p>
      )}

      <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
        {labels?.button_text || t('Send message', 'إرسال الرسالة')}
      </Button>
    </form>
  )
}
