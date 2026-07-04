const geoTz = require('geo-tz');

// Offset (in minutes) of `timeZone` at a given UTC instant.
function offsetMinutesAt(timeZone, utcMs) {
    const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    const parts = dtf.formatToParts(new Date(utcMs)).reduce((acc, p) => {
        acc[p.type] = p.value;
        return acc;
    }, {});
    const hour = parts.hour === '24' ? '00' : parts.hour;
    const asUTC = Date.UTC(
        Number(parts.year), Number(parts.month) - 1, Number(parts.day),
        Number(hour), Number(parts.minute), Number(parts.second)
    );
    return (asUTC - utcMs) / 60000;
}

// Given a wall-clock birth date/time and coordinates, find the IANA time
// zone and the UTC offset (in hours) actually in effect on that date -
// correctly accounting for historical DST rules, not just the zone's
// present-day offset.
function getUtcOffsetHours(latitude, longitude, birthDateStr, birthTimeStr) {
    const zones = geoTz.find(latitude, longitude);
    if (!zones || zones.length === 0) {
        throw new Error('Could not determine time zone for these coordinates');
    }
    const timeZone = zones[0];

    const [year, month, day] = birthDateStr.split('-').map(Number);
    const [hour, minute, second = 0] = birthTimeStr.split(':').map(Number);

    let guessUTC = Date.UTC(year, month - 1, day, hour, minute, second);
    let offset = offsetMinutesAt(timeZone, guessUTC);
    // Refine once against the corrected instant to settle near DST transitions.
    offset = offsetMinutesAt(timeZone, guessUTC - offset * 60000);

    return { timeZone, utcOffsetHours: offset / 60 };
}

module.exports = { getUtcOffsetHours };
