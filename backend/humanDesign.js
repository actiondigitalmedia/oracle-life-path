// humanDesign.js

const fetchHumanDesign = async (birth_date, birth_time, location) => {
    try {
        const response = await fetch(`https://api.humandesignapi.nl/v2/charts`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer YOUR_API_KEY',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ birth_date, birth_time, location })
        });
        return await response.json();
    } catch (error) {
        throw new Error('Failed to fetch human design charts');
    }
};

module.exports = { fetchHumanDesign };
