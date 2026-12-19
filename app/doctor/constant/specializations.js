import { supabase } from '../../../providers/supabaseClient';

const FALLBACK_SPECIALIZATIONS = [
  { value: "general_practitioner", nameKey: "general_practitioner" },
  { value: "pediatrician", nameKey: "pediatrician" },
  { value: "cardiologist", nameKey: "cardiologist" },
  { value: "dermatologist", nameKey: "dermatologist" },
  { value: "neurologist", nameKey: "neurologist" },
  { value: "surgeon", nameKey: "surgeon" },
  { value: "psychiatrist", nameKey: "psychiatrist" },
  { value: "dentist", nameKey: "dentist" },
  { value: "ophthalmologist", nameKey: "ophthalmologist" },
  { value: "ent_specialist", nameKey: "categories.ent_specialist" },
  { value: "gastroenterologist", nameKey: "gastroenterologist" },
  { value: "endocrinologist", nameKey: "endocrinologist" },
  { value: "oncologist", nameKey: "oncologist" },
  { value: "allergist", nameKey: "allergist" },
  { value: "physiotherapist", nameKey: "physiotherapist" },
  { value: "traumatologist", nameKey: "traumatologist" },
  { value: "gynecologist", nameKey: "gynecologist" },
  { value: "urologist", nameKey: "urologist" },
  { value: "pulmonologist", nameKey: "pulmonologist" },
  { value: "nephrologist", nameKey: "nephrologist" },
  { value: "rheumatologist", nameKey: "rheumatologist" },
  { value: "infectiousDiseasesSpecialist", nameKey: "infectiousDiseasesSpecialist" },
  { value: "psychologist", nameKey: "psychologist" },
  { value: "nutritionist", nameKey: "nutritionist" },
  { value: "radiologist", nameKey: "radiologist" },
  { value: "anesthesiologist", nameKey: "anesthesiologist" },
  { value: "oncologist_radiation", nameKey: "oncologist_radiation" },
  { value: "endoscopy_specialist", nameKey: "endoscopy_specialist" },
  { value: "ultrasound_specialist", nameKey: "ultrasound_specialist" },
  { value: "laboratory_diagnostician", nameKey: "laboratory_diagnostician" },
  { value: "immunologist", nameKey: "immunologist" },
  { value: "genetics_specialist", nameKey: "genetics_specialist" },
  { value: "geriatrician", nameKey: "geriatrician" },
  { value: "toxicologist", nameKey: "toxicologist" },
  { value: "forensic_expert", nameKey: "forensic_expert" },
  { value: "epidemiologist", nameKey: "epidemiologist" },
  { value: "pathologist", nameKey: "pathologist" },
  { value: "rehabilitologist", nameKey: "rehabilitologist" },
  { value: "manual_therapist", nameKey: "manual_therapist" },
  { value: "chiropractor", nameKey: "chiropractor" },
  { value: "reflexologist", nameKey: "reflexologist" },
  { value: "massage_therapist", nameKey: "massage_therapist" },
  { value: "dietitian", nameKey: "dietitian" },
  { value: "sexologist", nameKey: "sexologist" },
  { value: "phlebologist", nameKey: "phlebologist" },
  { value: "mammologist", nameKey: "mammologist" },
  { value: "proctologist", nameKey: "proctologist" },
  { value: "andrologist", nameKey: "andrologist" },
  { value: "reproductive_specialist", nameKey: "reproductive_specialist" },
  { value: "transfusiologist", nameKey: "transfusiologist" },
  { value: "balneologist", nameKey: "balneologist" },
  { value: "infectious_disease_specialist_pediatric", nameKey: "infectious_disease_specialist_pediatric" },
  { value: "pediatric_gastroenterologist", nameKey: "pediatric_gastroenterologist" },
  { value: "pediatric_cardiologist", nameKey: "pediatric_cardiologist" },
  { value: "pediatric_neurologist", nameKey: "pediatric_neurologist" },
  { value: "pediatric_surgeon", nameKey: "pediatric_surgeon" },
  { value: "neonatologist", nameKey: "neonatologist" },
  { value: "speech_therapist", nameKey: "speech_therapist" },
  { value: "ergotherapist", nameKey: "ergotherapist" },
  { value: "osteopath", nameKey: "osteopath" },
  { value: "homeopath", nameKey: "homeopath" },
  { value: "acupuncturist", nameKey: "acupuncturist" },
];

let _specializations = [...FALLBACK_SPECIALIZATIONS];
let _loaded = false;
let _loadingPromise = null;

const toValue = (nameEn) =>
  nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

export const loadSpecializations = async () => {
  if (_loaded) return _specializations;
  if (_loadingPromise) return _loadingPromise;

  _loadingPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from('specializations')
        .select('id, name_uk, name_en, icon, slug, display_order')
        .eq('is_active', true)
        .order('display_order', { ascending: true, nullsFirst: false });

      if (error) throw error;

      if (data && data.length > 0) {
        _specializations = data.map((spec) => ({
          value: spec.slug ?? toValue(spec.name_en),
          nameKey: spec.slug ?? toValue(spec.name_en),
          id: spec.id,
          name_uk: spec.name_uk,
          name_en: spec.name_en,
          icon: spec.icon ?? null,
          display_order: spec.display_order ?? 999999,
        }));
        _loaded = true;
      }
    } catch (err) {
      console.warn(err.message);
    } finally {
      _loadingPromise = null;
    }

    return _specializations;
  })();

  return _loadingPromise;
};

export const reloadSpecializations = () => {
  _loaded = false;
  _loadingPromise = null;
  _specializations = [...FALLBACK_SPECIALIZATIONS];
};

export const getSpecName = (spec, lang, t) => {
  if (!spec) return '';
  if (lang && lang.startsWith('en')) {
    return spec.name_en ?? (t ? t(spec.nameKey) : spec.nameKey);
  }
  return spec.name_uk ?? (t ? t(spec.nameKey) : spec.nameKey);
};

export const specializations = new Proxy(FALLBACK_SPECIALIZATIONS, {
  get(_, prop) {
    return _specializations[prop];
  },
  has(_, prop) {
    return prop in _specializations;
  },
  ownKeys() {
    return Reflect.ownKeys(_specializations);
  },
  getOwnPropertyDescriptor(_, prop) {
    return Object.getOwnPropertyDescriptor(_specializations, prop);
  },
});