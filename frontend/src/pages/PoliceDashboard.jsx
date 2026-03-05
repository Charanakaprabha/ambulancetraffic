import { useState, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Circle } from '@react-google-maps/api';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';

const containerStyle = {
    width: '100%',
    height: '100%'
};

// Default police location (Traffic Signal)
const defaultCenter = {
    lat: 17.640982,
    lng: 83.019201
};

function PoliceDashboard() {
    const [alerts, setAlerts] = useState([]);
    const [stationLocation, setStationLocation] = useState(defaultCenter);
    const [socket, setSocket] = useState(null);

    const navigate = useNavigate();

    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: '' // Blank API key
    });

    useEffect(() => {
        // Check auth
        const token = localStorage.getItem('token');
        const role = localStorage.getItem('role');
        if (!token || role !== 'police') navigate('/login');

        // Connect socket
        const newSocket = io();
        setSocket(newSocket);

        // Initial registration as police with static or current browser location
        newSocket.on('connect', () => {
            newSocket.emit('register', { role: 'police', location: stationLocation });
        });

        // Listen for alerts
        newSocket.on('triggerAlert', (data) => {
            // Add or update the alert
            setAlerts(prevAlerts => {
                const exists = prevAlerts.find(a => a.ambulanceId === data.ambulanceId);
                if (exists) {
                    return prevAlerts.map(a => a.ambulanceId === data.ambulanceId ? data : a);
                }
                return [...prevAlerts, data];
            });
            playSiren();
        });

        // Listen for cancellations
        newSocket.on('cancelAlert', (data) => {
            setAlerts(prevAlerts => prevAlerts.filter(a => a.ambulanceId !== data.ambulanceId));
        });

        return () => newSocket.disconnect();
    }, [navigate]);

    const playSiren = () => {
        const audio = new Audio('/siren_placeholder.mp3'); // Assumes an asset exists
        audio.play().catch(e => console.log('Audio blocked', e));
    };

    const handleClearAlert = (id) => {
        setAlerts(prevAlerts => prevAlerts.filter(a => a.ambulanceId !== id));
    };

    return (
        <div className="dashboard-layout">
            <header className="dashboard-header police-theme">
                <div className="title">Traffic Police Portal</div>
                <div className="status">
                    Monitoring Traffic Junctions
                </div>
            </header>

            <div className="dashboard-content">
                <div className="map-container">
                    {isLoaded ? (
                        <GoogleMap
                            mapContainerStyle={containerStyle}
                            center={stationLocation}
                            zoom={14}
                            options={{ mapTypeControl: false, streetViewControl: false }}
                        >
                            {/* Police Station Marker */}
                            <Marker position={stationLocation} icon="http://maps.google.com/mapfiles/ms/icons/blue-dot.png" />
                            <Circle
                                center={stationLocation}
                                radius={1000} // 1 km radius visualization
                                options={{
                                    strokeColor: '#FF0000',
                                    strokeOpacity: 0.8,
                                    strokeWeight: 2,
                                    fillColor: '#FF0000',
                                    fillOpacity: 0.15,
                                }}
                            />

                            {/* Approaching Ambulance Markers */}
                            {alerts.map((alert) => (
                                <Marker
                                    key={alert.ambulanceId}
                                    position={alert.ambulanceLocation}
                                    icon="http://maps.google.com/mapfiles/ms/icons/red-dot.png"
                                />
                            ))}

                        </GoogleMap>
                    ) : (
                        <div className="map-placeholder">Loading Map...</div>
                    )}
                </div>

                <div className="sidebar">
                    <h2>Active Alerts</h2>
                    <p>Any ambulance approaching within a 1km radius of your station forms an alert below.</p>

                    <div className="alerts-container">
                        {alerts.length === 0 ? (
                            <div className="no-alert">No Approaching Ambulances</div>
                        ) : (
                            alerts.map(alert => (
                                <div className="alert-card" key={alert.ambulanceId}>
                                    <h4>🚨 AMBULANCE APPROACHING 🚨</h4>
                                    <p><strong>Distance:</strong> {alert.distance} km</p>
                                    <p><strong>Lat:</strong> {alert.ambulanceLocation.lat.toFixed(4)}</p>
                                    <p><strong>Lng:</strong> {alert.ambulanceLocation.lng.toFixed(4)}</p>
                                    <button className="btn-clear" onClick={() => handleClearAlert(alert.ambulanceId)}>Acknowledge & Clear Traffic</button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default PoliceDashboard;
