  function getuserLocation() {
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            console.log('Latitude:', lat + ' Longitude:', lon);
             const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}`;
            fetch(url)
                .then(response => response.json())
                .then(data => {
                    const salatimes = data.data.timings;
                    console.log(salatimes);
                    document.getElementById('fajr-time').innerText =   salatimes.Fajr;
                    document.getElementById('dhuhr-time').innerText = salatimes.Dhuhr;   
                    document.getElementById('asr-time').innerText =  salatimes.Asr;
                    document.getElementById('maghrib-time').innerText =  salatimes.Maghrib;
                    document.getElementById('isha-time').innerText =  salatimes.Isha;
                })
                .catch(error => console.error('Error fetching salat times:', error));
        }
    )
}

getuserLocation();