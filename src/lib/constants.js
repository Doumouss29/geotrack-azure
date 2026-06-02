export const STATUS_CONFIG = {
  ouvert: { label: 'Ouvert', color: 'bg-blue-100 text-blue-800 border-blue-200', dot: 'bg-blue-500' },
  en_cours: { label: 'En cours', color: 'bg-orange-100 text-orange-800 border-orange-200', dot: 'bg-orange-500' },
  en_attente: { label: 'En attente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', dot: 'bg-yellow-500' },
  resolu: { label: 'Résolu', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' },
  cloture: { label: 'Clôturé', color: 'bg-gray-100 text-gray-600 border-gray-200', dot: 'bg-gray-400' },
  suspendu: { label: 'Suspendu', color: 'bg-purple-100 text-purple-800 border-purple-200', dot: 'bg-purple-500' },
  abandonne: { label: 'Abandonné', color: 'bg-red-50 text-red-400 border-red-200', dot: 'bg-red-300' },
};

export const PRIORITY_CONFIG = {
  critique: { label: 'Critique', color: 'bg-red-100 text-red-800 border-red-200', icon: '🔴' },
  haute: { label: 'Haute', color: 'bg-orange-100 text-orange-800 border-orange-200', icon: '🟠' },
  normale: { label: 'Normale', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: '🔵' },
  basse: { label: 'Basse', color: 'bg-gray-100 text-gray-600 border-gray-200', icon: '⚪' },
};

export const TYPE_CONFIG = {
  anomalie: { label: 'Anomalie', color: 'bg-red-100 text-red-700 border-red-200' },
  evolution: { label: 'Évolution', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  question: { label: 'Question', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
};

export const ENVIRONMENT_CONFIG = {
  production: { label: 'Production', color: 'bg-red-50 text-red-600' },
  recette: { label: 'Recette', color: 'bg-yellow-50 text-yellow-600' },
  developpement: { label: 'Développement', color: 'bg-blue-50 text-blue-600' },
};

export const STATUS_TRANSITIONS = {
  ouvert: ['en_cours'],
  en_cours: ['en_attente', 'resolu', 'suspendu'],
  en_attente: ['en_cours', 'resolu', 'suspendu'],
  resolu: ['cloture', 'en_cours'],
  cloture: [],
  suspendu: ['en_cours', 'abandonne'],
  abandonne: [],
};

export const ROLES = {
  admin: 'Admin',
  super_admin: 'Super Admin',
  user: 'Utilisateur',
  utilisateur: 'Utilisateur',
};

// Profils utilisateurs liés à une entreprise
export const USER_PROFILES = ['Chef de projet', 'SIFOR', 'CET'];

export const PROFILE_COLORS = {
  'Chef de projet': 'bg-blue-100 text-blue-700',
  'SIFOR': 'bg-purple-100 text-purple-700',
  'CET': 'bg-emerald-100 text-emerald-700',
};