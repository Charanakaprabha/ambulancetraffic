module.exports = (io) => {
    let ambulances = {}; // socketId -> { location: {lat, lng} }
    let police = {}; // socketId -> { location: {lat, lng} }

    // Haversine formula to calculate distance in km
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371; // Earth's radius in km
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * (Math.PI / 180)) *
            Math.cos(lat2 * (Math.PI / 180)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);

        // Join room based on role
        socket.on('register', ({ role, location }) => {
            if (role === 'ambulance') {
                ambulances[socket.id] = { location };
                socket.join('ambulances');
            } else if (role === 'police') {
                police[socket.id] = { location };
                socket.join('polices');
            }
            console.log(`Registered ${role} - ${socket.id}`);
        });

        socket.on('updateLocation', ({ role, location }) => {
            if (role === 'ambulance') {
                ambulances[socket.id] = { location };

                // Check proximity to all police locations
                for (const [policeId, policeData] of Object.entries(police)) {
                    if (policeData.location) {
                        const distance = calculateDistance(
                            location.lat,
                            location.lng,
                            policeData.location.lat,
                            policeData.location.lng
                        );

                        // If within 1 km, trigger alert
                        if (distance <= 1) {
                            io.to(policeId).emit('triggerAlert', {
                                ambulanceId: socket.id,
                                distance: distance.toFixed(2),
                                ambulanceLocation: location
                            });
                        }
                    }
                }
            } else if (role === 'police') {
                police[socket.id] = { location };
            }
        });

        socket.on('stopEmergency', () => {
            if (ambulances[socket.id]) {
                io.to('polices').emit('cancelAlert', { ambulanceId: socket.id });
            }
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
            if (ambulances[socket.id]) {
                delete ambulances[socket.id];
                io.to('polices').emit('cancelAlert', { ambulanceId: socket.id });
            }
            if (police[socket.id]) delete police[socket.id];
        });
    });
};
