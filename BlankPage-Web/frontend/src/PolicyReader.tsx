/// <reference types="vite/client" />
import { useState } from 'react'
import { LanguageSwitch, useLanguage, useText } from './language'
import termsZh from '../../../docs/policy/v0/zh-CN.md?raw'
import termsEn from '../../../docs/policy/v0/en.md?raw'
import privacyZh from '../../../docs/policy/v0/privacy-zh.md?raw'
import privacyEn from '../../../docs/policy/v0/privacy-en.md?raw'
import noticeZh from '../../../docs/policy/v0/notice-zh.md?raw'
import noticeEn from '../../../docs/policy/v0/notice-en.md?raw'
import guideZh from '../../../docs/policy/v0/disclaimer-zh.md?raw'
import guideEn from '../../../docs/policy/v0/disclaimer-en.md?raw'

const documents = {
  zh: [['使用条款', termsZh], ['使用须知', guideZh], ['隐私说明', privacyZh], ['服务状态公告', noticeZh]],
  en: [['Terms & Conditions', termsEn], ['User guide', guideEn], ['Privacy notice', privacyEn], ['Service status', noticeEn]],
}

// Render the policy files as plain React text. Navigation is provided by the reader.
function paragraphs(source: string) {
  return source.split(/\r?\n/).map((line, index) => {
    if (!line.trim() || line.startsWith('# ') || (index < 7 && line.includes('.md)'))) return null
    line = line.replace(/\[([^\]]+)\]\([\w-]+\.md\)/g, '$1')
    if (line.startsWith('## ')) return <h3 key={index}>{line.slice(3)}</h3>
    if (line.startsWith('### ')) return <h4 key={index}>{line.slice(4)}</h4>
    const parts = line.replace(/^- /, '• ').replace(/^\*([^*]+)\*$/, '$1').split('**')
    return <p key={index}>{parts.map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part)}</p>
  })
}

export function PolicyReader({ close }: { close: () => void }) {
  const lang = useLanguage()
  const t = useText()
  const [selected, select] = useState(0)
  const [title, source] = documents[lang][selected]
  return <>
    <div className="policy-actions">
      <LanguageSwitch />
      <button type="button" onClick={close}>{t('Close')}</button>
    </div>
    <div className="policy-sections" role="group" aria-labelledby="screen-title">
      {documents[lang].map(([name], index) =>
        <button type="button" key={index} aria-pressed={index === selected}
          onClick={() => select(index)}>{name}</button>)}
    </div>
    <article key={selected} className="policy-text" tabIndex={0} aria-label={title}>
      <p><strong>{lang === 'zh' ? '条款尚未发布。' : 'Terms have not yet been published.'}</strong></p>
      {paragraphs(source)}
    </article>
  </>
}
