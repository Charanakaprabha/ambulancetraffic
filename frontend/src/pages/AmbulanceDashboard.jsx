import { useState, useEffect, useRef } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';

const containerStyle = {
    width: '100%',
    height: '100%'
};

// Default center (placeholder: San Francisco, but ideally get user's location)
const defaultCenter = {
    lat: 17.3850,
    lng: 78.4867
};

function AmbulanceDashboard() {
    const [emergencyActive, setEmergencyActive] = useState(false);
    const [currentLocation, setCurrentLocation] = useState(defaultCenter);
    const [socket, setSocket] = useState(null);

    const navigate = useNavigate();
    const watchIdRef = useRef(null);

    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: '' // API Key intentionally blank until provided by user
    });

    useEffect(() => {
        // Check auth
        const token = localStorage.getItem('token');
        const role = localStorage.getItem('role');
        if (!token || role !== 'ambulance') navigate('/login');

        // Connect socket
        const newSocket = io();
        setSocket(newSocket);

        // Register
        newSocket.on('connect', () => {
            newSocket.emit('register', { role: 'ambulance', location: currentLocation });
        });

        // Cleanup
        return () => {
            if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
            newSocket.disconnect();
        };
    }, [navigate]);

    const startEmergency = () => {
        setEmergencyActive(true);

        // Start watching location
        if (navigator.geolocation) {
            watchIdRef.current = navigator.geolocation.watchPosition((position) => {
                const newPos = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                setCurrentLocation(newPos);

                // Emit to server
                if (socket) {
                    socket.emit('updateLocation', { role: 'ambulance', location: newPos });
                }
            }, (error) => {
                console.error("Error watching location", error);
                alert("Please enable location services for real-time tracking.");
            }, {
                enableHighAccuracy: true
            });
        } else {
            alert('Geolocation is not supported by this browser.');
        }
    };

    const stopEmergency = () => {
        setEmergencyActive(false);
        if (watchIdRef.current) {
            navigator.geolocation.clearWatch(watchIdRef.current);
        }
        if (socket) {
            socket.emit('stopEmergency');
        }
    };

    return (
        <div className="dashboard-layout">
            <header className="dashboard-header ambulance-theme">
                <div className="title">Ambulance Driver Portal</div>
                <div className="status">
                    Status: <span className={emergencyActive ? 'status-active' : 'status-inactive'}>
                        {emergencyActive ? 'ON EMERGENCY' : 'Standby'}
                    </span>
                </div>
            </header>

            <div className="dashboard-content">
                <div className="map-container">
                    {isLoaded ? (
                        <GoogleMap
                            mapContainerStyle={containerStyle}
                            center={currentLocation}
                            zoom={14}
                            options={{ mapTypeControl: false, streetViewControl: false }}
                        >
                            <Marker position={currentLocation} icon="http://maps.google.com/mapfiles/ms/icons/red-dot.png" />
                        </GoogleMap>
                    ) : (
                        <div className="map-placeholder">Loading Map...</div>
                    )}
                </div>

                <div className="sidebar">
                    <h2>Emergency Controls</h2>
                    <p>When you start an emergency, your live location will be shared with the Traffic Police dashboard.</p>

                    <div className="controls">
                        {!emergencyActive ? (
                            <button className="btn-start" onClick={startEmergency}>
                                Start Emergency
                            </button>
                        ) : (
                            <button className="btn-stop" onClick={stopEmergency}>
                                Stop Emergency
                            </button>
                        )}
                    </div>

                    <div className="info-panel">
                        <h3>Current Location</h3>
                        <p>Lat: {currentLocation.lat.toFixed(4)}</p>
                        <p>Lng: {currentLocation.lng.toFixed(4)}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AmbulanceDashboard;
