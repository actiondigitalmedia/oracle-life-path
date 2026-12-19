/**
 * LLM Integration Module for Oracle Life Path
 * Uses DeepSeek API to generate rich, personalized interpretations
 */

require('dotenv').config();

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_API_KEY = process.env.deepseekapi;
const MODEL = 'deepseek-v4-flash';

const PLAIN_PROSE = ' Write in plain prose only. Do not use markdown headings (# ## ###), bold markers, or bullet markdown. Use short paragraphs separated by blank lines.';

function cleanLlmText(text) {
    if (!text || typeof text !== 'string') return text;
    return text
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/^[-*]\s+/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

async function callDeepSeek(systemPrompt, userPrompt, maxTokens = 2200) {
    if (!DEEPSEEK_API_KEY) {
        console.error('DeepSeek API key not configured');
        return null;
    }

    try {
        const response = await fetch(DEEPSEEK_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: MODEL,
                messages: [
                    { role: 'system', content: systemPrompt + PLAIN_PROSE },
                    { role: 'user', content: userPrompt }
                ],
                temperature: 0.7,
                max_tokens: maxTokens
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('DeepSeek API error:', response.status, errorText);
            return null;
        }

        const data = await response.json();
        return cleanLlmText(data.choices?.[0]?.message?.content || null);
    } catch (error) {
        console.error('DeepSeek API call failed:', error);
        return null;
    }
}

async function generateNumerologyInterpretation(numerologyData, fullName) {
    const systemPrompt = `You are a master numerologist. Provide warm, insightful, personalized interpretations. Speak directly to the person.`;

    const userPrompt = `Generate a comprehensive numerology reading for ${fullName}.

Life Path: ${numerologyData.life_path}
Expression: ${numerologyData.expression}
Soul Urge: ${numerologyData.soul_urge}
Personality: ${numerologyData.personality}
Birthday number: ${numerologyData.birthday}

Go deep. Cover all of the following in multiple rich paragraphs (at least six):
1) How the letters and vowels of their name feed Expression and Soul Urge — what the name vibration asks of them.
2) The Birthday number as a lifelong “journey flavor” and how it colors the Life Path.
3) Interplay of Life Path, Expression, and Soul Urge — where they reinforce each other and where they create creative tension.
4) Personality number as the outer mask versus the inner urge.
5) Concrete suggestions for work, relationships, and daily rhythm that fit these numbers.
6) A short closing note of encouragement.

Avoid generic platitudes. Be specific to these numbers.`;

    return await callDeepSeek(systemPrompt, userPrompt, 2800);
}

async function generateAstrologyInterpretation(astrologyData, fullName) {
    const systemPrompt = `You are an experienced Western astrologer. Warm, practical natal readings. Speak directly to the person.`;

    const placements = astrologyData.placements || [];
    const aspects = astrologyData.aspects || [];
    const find = (name) => placements.find(p => (p.body || '').toLowerCase() === name) || {};
    const sun = find('sun');
    const moon = find('moon');
    const asc = find('ascendant');
    const mercury = find('mercury');
    const venus = find('venus');
    const mars = find('mars');
    const aspectList = aspects.slice(0, 12).map(a =>
        `${a.a || a.body1} ${a.kind || a.aspect_name} ${a.b || a.body2} (orb: ${a.orb}°)`
    ).join('\n');

    const userPrompt = `Natal chart reading for ${fullName}.

Sun: ${sun.sign || 'Unknown'} at ${sun.degree || 0}°
Moon: ${moon.sign || 'Unknown'}
Ascendant: ${asc.sign || 'Unknown'}
Mercury: ${mercury.sign || 'Unknown'}
Venus: ${venus.sign || 'Unknown'}
Mars: ${mars.sign || 'Unknown'}

Aspects:
${aspectList || 'None listed'}

Write a rich multi-paragraph Western astrology reading (at least six paragraphs) covering:
- Big Three: Sun identity, Moon emotional needs, Ascendant presentation
- Personal planets: Mercury mind/communication, Venus love/values, Mars drive/anger
- Key aspects and how they shape tension and gifts
- Growth edges and integration practices for daily life
Keep it vivid and personal, not a textbook list.`;

    return await callDeepSeek(systemPrompt, userPrompt, 2800);
}

async function generateHumanDesignInterpretation(hdData, fullName) {
    const systemPrompt = `You are a Human Design analyst. Accessible, empowering, practical. Speak directly to the person. Note: Human Design is a modern synthesis, not an ancient tradition.`;

    const definedCenters = Array.isArray(hdData.defined_centers) ? hdData.defined_centers : [];
    const undefinedCenters = Array.isArray(hdData.undefined_centers) ? hdData.undefined_centers : [];
    const personalityGatesObj = hdData.personality_gates || {};
    const designGatesObj = hdData.design_gates || {};
    const personalityGatesList = Object.entries(personalityGatesObj).map(([planet, [gate, line]]) => `Gate ${gate}.${line} (${planet})`);
    const designGatesList = Object.entries(designGatesObj).map(([planet, [gate, line]]) => `Gate ${gate}.${line} (${planet})`);

    const userPrompt = `Human Design reading for ${fullName}. Make this substantially longer and more useful than a summary card.

Type: ${hdData.type}
Strategy: ${hdData.strategy}
Authority: ${hdData.authority}
Profile: ${hdData.profile}
Defined centers: ${definedCenters.join(', ') || 'None'}
Undefined centers: ${undefinedCenters.join(', ') || 'None'}
Personality gates: ${personalityGatesList.join(', ') || 'Various'}
Design gates: ${designGatesList.join(', ') || 'Various'}

Write at least eight rich paragraphs covering:
1) Type aura and how energy moves with others
2) Strategy in concrete decision situations (work, love, creative projects)
3) Authority as the body’s yes/no — how to practice it this week
4) Profile lines — conscious vs unconscious roles
5) Defined centers as reliable gifts; undefined centers as wisdom through conditioning (name the traps)
6) Themes from key personality and design gates (pick the most relevant)
7) Daily living tips: sleep, work cadence, relationships, rest
8) A short closing invitation to experiment, not believe blindly`;

    return await callDeepSeek(systemPrompt, userPrompt, 3200);
}

async function generateJyotishInterpretation(jyotishData, fullName) {
    const systemPrompt = `You are a Vedic (Jyotish) astrologer. Warm, clear, culturally respectful. Speak directly to the person.`;

    const placements = jyotishData.placements || [];
    const find = (name) => placements.find(p => (p.body || '').toLowerCase() === name) || {};
    const sun = find('sun');
    const moon = find('moon');
    const nak = jyotishData.nakshatras || {};

    const userPrompt = `Jyotish reading for ${fullName}.

Ayanamsha: ${jyotishData.ayanamsha_used || 'lahiri'}
Sidereal Sun: ${sun.sign || 'Unknown'}
Sidereal Moon: ${moon.sign || 'Unknown'}
Moon Nakshatra: ${nak.moon || 'Unknown'} Pada ${nak.moon_pada || '—'}

Provide a rich multi-paragraph reading covering sidereal sun nature, moon and nakshatra emotional pattern, dharma themes, and practical guidance. At least four substantial paragraphs.`;

    return await callDeepSeek(systemPrompt, userPrompt, 2400);
}

async function generateCulturalInterpretation(cultural, fullName) {
    const systemPrompt = `You are a comparative mythologist and folk-astrology guide. Weave Chinese, Mayan, Druidic, and Egyptian birth symbols into one coherent personal narrative. Speak directly to the person.`;

    const c = cultural?.chinese || {};
    const m = cultural?.mayan || {};
    const d = cultural?.druidic || {};
    const e = cultural?.egyptian || {};

    const userPrompt = `Cultural zodiac synthesis for ${fullName}.

Chinese: ${c.label || c.summary || 'Unknown'}
Mayan Tzolkin: ${m.label || m.summary || 'Unknown'}
Druidic/Celtic tree: ${d.label || d.summary || 'Unknown'}
Egyptian current: ${e.label || e.summary || 'Unknown'}

Write a rich multi-paragraph interpretation that honors each tradition and shows how they echo or balance each other in this person's life. At least four paragraphs.`;

    return await callDeepSeek(systemPrompt, userPrompt, 2400);
}

async function generateDoshaInterpretation(doshaData, fullName) {
    const systemPrompt = `You are an Ayurvedic wellness guide. Warm, practical, non-dogmatic. Speak directly to the person.`;

    const scores = doshaData.scores || {
        vata: doshaData.vata_score,
        pitta: doshaData.pitta_score,
        kapha: doshaData.kapha_score,
    };
    const dominant = doshaData.dominant || doshaData.dominant_dosha;
    const secondary = doshaData.secondary || doshaData.secondary_dosha;

    const userPrompt = `Ayurvedic dosha interpretation for ${fullName}.

Dominant: ${dominant}
Secondary: ${secondary || '—'}
Scores — Vata: ${scores.vata}, Pitta: ${scores.pitta}, Kapha: ${scores.kapha}

Write at least five paragraphs:
1) Describe their constitution in lived terms (mind, digestion, energy, weather sensitivity).
2) How the secondary dosha modifies the primary.
3) How to balance — diet and flavors that help.
4) Movement, sleep, and daily rhythm suggestions.
5) Signs of imbalance to watch and gentle resets.

Be specific to these scores. Avoid medical claims; frame as lifestyle wisdom.`;

    return await callDeepSeek(systemPrompt, userPrompt, 2400);
}

async function generateDharmaInterpretation(dharmaData, fullName, chartSummary = {}) {
    const systemPrompt = `You are a dharma guide weaving life-purpose language with a multi-system chart. Warm, clear, empowering. Speak directly to the person.`;

    const userPrompt = `Dharma / life-path interpretation for ${fullName}.

Archetype: ${dharmaData.archetype || 'Unknown'}
Purpose statement: ${dharmaData.purpose_statement || ''}
Key strengths / callings: ${JSON.stringify(dharmaData.key_strengths || [])}
Recommended path: ${dharmaData.recommended_path || ''}

Supporting chart summary (use to align suggestions — do not contradict these facts):
${JSON.stringify(chartSummary, null, 2).slice(0, 3500)}

Write at least six paragraphs:
1) Body of explanation — what this archetype means in their life.
2) How it echoes themes from numerology / design / astrology / dosha when relevant.
3–4) Concrete suggestions for vocation, service, creative work, and relationships.
5) Growth edges and traps for this archetype.
6) A short closing blessing that honors their path (keep the blessing warm and sincere).`;

    return await callDeepSeek(systemPrompt, userPrompt, 2800);
}

async function generateMasterProfile(profileBundle, fullName) {
    const systemPrompt = `You are an oracle synthesizing many wisdom systems into one master life-path profile. Warm, clear, empowering. Speak directly to the person. No markdown headings. Always end with a short closing blessing.`;

    const userPrompt = `Create a Master Profile for ${fullName} drawing from ALL of the following systems. Weave them into one coherent narrative (6–10 paragraphs) with a short closing blessing — do not flatten into a dry summary; keep the summing-up and blessing style.

DATA:
${JSON.stringify(profileBundle, null, 2).slice(0, 6000)}

Emphasize cross-system themes, gifts, growth edges, and practical living guidance.`;

    return await callDeepSeek(systemPrompt, userPrompt, 3200);
}

async function generateAllInterpretations(profile, fullName, extras = {}) {
    const results = {
        numerology_llm_interpretation: null,
        astrology_llm_interpretation: null,
        human_design_llm_interpretation: null,
        jyotish_llm_interpretation: null,
        cultural_llm_interpretation: null,
        dosha_llm_interpretation: null,
        dharma_llm_interpretation: null,
        master_llm_interpretation: null,
    };

    const [numerologyInterp, astrologyInterp, hdInterp] = await Promise.all([
        generateNumerologyInterpretation(profile.numerology, fullName),
        generateAstrologyInterpretation(profile.astrology, fullName),
        generateHumanDesignInterpretation(profile.human_design, fullName),
    ]);

    results.numerology_llm_interpretation = numerologyInterp;
    results.astrology_llm_interpretation = astrologyInterp;
    results.human_design_llm_interpretation = hdInterp;

    const [jyotishInterp, culturalInterp] = await Promise.all([
        extras.jyotish
            ? generateJyotishInterpretation(extras.jyotish, fullName)
            : Promise.resolve(null),
        (profile.cultural_zodiacs || extras.cultural)
            ? generateCulturalInterpretation(profile.cultural_zodiacs || extras.cultural, fullName)
            : Promise.resolve(null),
    ]);

    results.jyotish_llm_interpretation = jyotishInterp;
    results.cultural_llm_interpretation = culturalInterp;

    const doshaPayload = extras.dosha || null;
    const dharmaPayload = extras.dharma || null;

    const chartSummary = {
        numerology: {
            life_path: profile.numerology?.life_path,
            expression: profile.numerology?.expression,
            soul_urge: profile.numerology?.soul_urge,
        },
        western: (profile.astrology?.placements || []).filter(p =>
            ['sun', 'moon', 'ascendant'].includes((p.body || '').toLowerCase())
        ),
        human_design: {
            type: profile.human_design?.type,
            strategy: profile.human_design?.strategy,
            authority: profile.human_design?.authority,
            profile: profile.human_design?.profile,
        },
        dosha: doshaPayload,
        cultural: profile.cultural_zodiacs || extras.cultural,
    };

    const [doshaInterp, dharmaInterp] = await Promise.all([
        doshaPayload
            ? generateDoshaInterpretation(doshaPayload, fullName)
            : Promise.resolve(null),
        dharmaPayload
            ? generateDharmaInterpretation(dharmaPayload, fullName, chartSummary)
            : Promise.resolve(null),
    ]);

    results.dosha_llm_interpretation = doshaInterp;
    results.dharma_llm_interpretation = dharmaInterp;

    const masterBundle = {
        ...chartSummary,
        jyotish: extras.jyotish ? {
            ayanamsha: extras.jyotish.ayanamsha_used,
            nakshatras: extras.jyotish.nakshatras,
            sun: (extras.jyotish.placements || []).find(p => (p.body || '').toLowerCase() === 'sun'),
        } : null,
        dharma: dharmaPayload,
    };

    results.master_llm_interpretation = await generateMasterProfile(masterBundle, fullName);

    return results;
}

module.exports = {
    callDeepSeek,
    cleanLlmText,
    generateNumerologyInterpretation,
    generateAstrologyInterpretation,
    generateHumanDesignInterpretation,
    generateJyotishInterpretation,
    generateCulturalInterpretation,
    generateDoshaInterpretation,
    generateDharmaInterpretation,
    generateMasterProfile,
    generateAllInterpretations,
};
