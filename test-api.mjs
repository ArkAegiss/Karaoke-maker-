import https from 'https';

const options = {
    method: 'GET',
    hostname: 'spotify-scraper.p.rapidapi.com',
    port: null,
    path: '/v1/track/download?track=Lego%20House%20Ed%20Sheeran',
    headers: {
        'x-rapidapi-key': '4aa2ffb26bmsh7ce70575bb7607dp18dc68jsnbc244997c8b2',
        'x-rapidapi-host': 'spotify-scraper.p.rapidapi.com'
    }
};

const req = https.request(options, function (res) {
    const chunks = [];

    res.on('data', function (chunk) {
        chunks.push(chunk);
    });

    res.on('end', function () {
        const body = Buffer.concat(chunks);
        console.log('Response status:', res.statusCode);
        console.log('Response headers:', JSON.stringify(res.headers, null, 2));
        console.log('\nResponse body:');
        try {
            const json = JSON.parse(body.toString());
            console.log(JSON.stringify(json, null, 2));
        } catch (e) {
            console.log(body.toString());
        }
    });
});

req.on('error', function (error) {
    console.error('Error:', error);
});

req.end();
