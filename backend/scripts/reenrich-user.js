/**
 * One-shot re-enrich LLM fields for a user (all systems including dosha/dharma).
 * Usage: node scripts/reenrich-user.js <userId>
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const db = require('../db');
const { generateAllInterpretations } = require('../llm');

function parseMaybe(v) {
  if (v == null) return v;
  if (typeof v === 'object') return v;
  try { return JSON.parse(v); } catch { return v; }
}

async function main() {
  const userId = Number(process.argv[2]);
  if (!userId) {
    console.error('Usage: node scripts/reenrich-user.js <userId>');
    process.exit(1);
  }

  const profile = (await db.query('SELECT * FROM user_profiles WHERE user_id = $1', [userId])).rows[0];
  const numerology = (await db.query('SELECT * FROM numerology_readings WHERE user_id = $1', [userId])).rows[0];
  const astrology = (await db.query('SELECT * FROM astrology_readings WHERE user_id = $1', [userId])).rows[0];
  const humanDesign = (await db.query('SELECT * FROM human_design_readings WHERE user_id = $1', [userId])).rows[0];
  const jyotish = (await db.query('SELECT * FROM jyotish_readings WHERE user_id = $1', [userId])).rows[0];
  const cultural = (await db.query('SELECT * FROM cultural_zodiac_readings WHERE user_id = $1', [userId])).rows[0];
  const dosha = (await db.query('SELECT * FROM dosha_readings WHERE user_id = $1', [userId])).rows[0];
  const dharmaRaw = (await db.query('SELECT * FROM dharma_assessments WHERE user_id = $1', [userId])).rows[0];

  if (!profile || !numerology) {
    console.error('Missing profile/numerology for user', userId);
    process.exit(1);
  }

  const completeProfile = {
    numerology,
    astrology: {
      ...astrology,
      placements: parseMaybe(astrology?.placements),
      aspects: parseMaybe(astrology?.aspects),
    },
    human_design: {
      ...humanDesign,
      personality_gates: parseMaybe(humanDesign?.personality_gates),
      design_gates: parseMaybe(humanDesign?.design_gates),
      defined_centers: parseMaybe(humanDesign?.defined_centers),
      undefined_centers: parseMaybe(humanDesign?.undefined_centers),
    },
    cultural_zodiacs: cultural ? {
      chinese: parseMaybe(cultural.chinese),
      mayan: parseMaybe(cultural.mayan),
      druidic: parseMaybe(cultural.druidic),
      egyptian: parseMaybe(cultural.egyptian),
    } : null,
  };

  const jy = jyotish ? {
    ...jyotish,
    placements: parseMaybe(jyotish.placements),
    nakshatras: parseMaybe(jyotish.nakshatras),
  } : null;

  let dharmaExtras = null;
  if (dharmaRaw) {
    const answersPayload = parseMaybe(dharmaRaw.questionnaire_answers) || {};
    dharmaExtras = {
      archetype: answersPayload.archetype || null,
      purpose_statement: dharmaRaw.purpose_statement,
      key_strengths: parseMaybe(dharmaRaw.key_strengths),
      recommended_path: dharmaRaw.recommended_path,
      scores: answersPayload.scores || {},
    };
  }

  console.log('Re-enriching', profile.full_name, 'deepseek key present:', !!process.env.deepseekapi);
  const llm = await generateAllInterpretations(completeProfile, profile.full_name, {
    jyotish: jy,
    cultural: completeProfile.cultural_zodiacs,
    dosha: dosha ? {
      dominant: dosha.dominant_dosha,
      secondary: dosha.secondary_dosha,
      scores: {
        vata: dosha.vata_score,
        pitta: dosha.pitta_score,
        kapha: dosha.kapha_score,
      },
    } : null,
    dharma: dharmaExtras,
  });

  const lens = Object.fromEntries(Object.entries(llm).map(([k, v]) => [k, v ? String(v).length : 0]));
  console.log('lengths', lens);

  if (llm.numerology_llm_interpretation) {
    await db.query('UPDATE numerology_readings SET llm_interpretation = $1 WHERE user_id = $2', [llm.numerology_llm_interpretation, userId]);
  }
  if (llm.astrology_llm_interpretation) {
    await db.query('UPDATE astrology_readings SET llm_interpretation = $1 WHERE user_id = $2', [llm.astrology_llm_interpretation, userId]);
  }
  if (llm.human_design_llm_interpretation) {
    await db.query('UPDATE human_design_readings SET llm_interpretation = $1 WHERE user_id = $2', [llm.human_design_llm_interpretation, userId]);
  }
  if (llm.jyotish_llm_interpretation) {
    await db.query('UPDATE jyotish_readings SET llm_interpretation = $1 WHERE user_id = $2', [llm.jyotish_llm_interpretation, userId]);
  }
  if (llm.cultural_llm_interpretation) {
    await db.query('UPDATE cultural_zodiac_readings SET llm_interpretation = $1 WHERE user_id = $2', [llm.cultural_llm_interpretation, userId]);
  }
  if (llm.dosha_llm_interpretation) {
    await db.query('UPDATE dosha_readings SET llm_interpretation = $1 WHERE user_id = $2', [llm.dosha_llm_interpretation, userId]);
  }
  if (llm.dharma_llm_interpretation) {
    await db.query('UPDATE dharma_assessments SET llm_interpretation = $1 WHERE user_id = $2', [llm.dharma_llm_interpretation, userId]);
  }
  if (llm.master_llm_interpretation) {
    await db.query(`
      INSERT INTO master_profiles (user_id, llm_interpretation)
      VALUES ($1, $2)
      ON CONFLICT (user_id) DO UPDATE SET llm_interpretation = EXCLUDED.llm_interpretation, updated_at = CURRENT_TIMESTAMP
    `, [userId, llm.master_llm_interpretation]);
  }
  console.log('done');
}

main().catch((e) => { console.error(e); process.exit(1); });
