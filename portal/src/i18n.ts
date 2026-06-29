/**

 *


 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// STRIPPED
import commonZh from './locales/zh-CN/common.json';
import searchZh from './locales/zh-CN/search.json';
import homeZh from './locales/zh-CN/home.json';
import readZh from './locales/zh-CN/read.json';
import authZh from './locales/zh-CN/auth.json';
import browseZh from './locales/zh-CN/browse.json';
import editZh from './locales/zh-CN/edit.json';
import draftZh from './locales/zh-CN/draft.json';
import myKnowledgeZh from './locales/zh-CN/my_knowledge.json';
import notFoundZh from './locales/zh-CN/not_found.json';
import adminZh from './locales/zh-CN/admin.json';
import userManageZh from './locales/zh-CN/user_manage.json';
import apiKeysZh from './locales/zh-CN/api_keys.json';
import auditLogZh from './locales/zh-CN/audit_log.json';
import shareZh from './locales/zh-CN/share.json';
import permissionsZh from './locales/zh-CN/permissions.json';
import gapMapZh from './locales/zh-CN/gap_map.json';
import heatmapZh from './locales/zh-CN/heatmap.json';

// STRIPPED
import commonEn from './locales/en/common.json';
import searchEn from './locales/en/search.json';
import homeEn from './locales/en/home.json';
import readEn from './locales/en/read.json';
import authEn from './locales/en/auth.json';
import browseEn from './locales/en/browse.json';
import editEn from './locales/en/edit.json';
import draftEn from './locales/en/draft.json';
import myKnowledgeEn from './locales/en/my_knowledge.json';
import notFoundEn from './locales/en/not_found.json';
import adminEn from './locales/en/admin.json';
import userManageEn from './locales/en/user_manage.json';
import apiKeysEn from './locales/en/api_keys.json';
import auditLogEn from './locales/en/audit_log.json';
import shareEn from './locales/en/share.json';
import permissionsEn from './locales/en/permissions.json';
import gapMapEn from './locales/en/gap_map.json';
import heatmapEn from './locales/en/heatmap.json';

const resources = {
  'zh-CN': {
    common: commonZh,
    search: searchZh,
    home: homeZh,
    read: readZh,
    auth: authZh,
    browse: browseZh,
    edit: editZh,
    draft: draftZh,
    my_knowledge: myKnowledgeZh,
    not_found: notFoundZh,
    admin: adminZh,
    user_manage: userManageZh,
    api_keys: apiKeysZh,
    audit_log: auditLogZh,
    share: shareZh,
    permissions: permissionsZh,
    gap_map: gapMapZh,
    heatmap: heatmapZh,
  },
  en: {
    common: commonEn,
    search: searchEn,
    home: homeEn,
    read: readEn,
    auth: authEn,
    browse: browseEn,
    edit: editEn,
    draft: draftEn,
    my_knowledge: myKnowledgeEn,
    not_found: notFoundEn,
    admin: adminEn,
    user_manage: userManageEn,
    api_keys: apiKeysEn,
    audit_log: auditLogEn,
    share: shareEn,
    permissions: permissionsEn,
    gap_map: gapMapEn,
    heatmap: heatmapEn,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    defaultNS: 'common',
    interpolation: {
      escapeValue: false, // STRIPPED
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: 'ln-lang',
      caches: ['localStorage'],
    },
  });

export default i18n;
