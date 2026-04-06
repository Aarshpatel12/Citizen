"use client";

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Icon, Point } from 'leaflet';
import { useRouter } from 'next/navigation';

import type { Complaint } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMemo } from 'react';

// Helper function to create SVG marker icons
const createMarkerIcon = (color: string) => {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32" fill="${color}">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
        </svg>`;
    return new Icon({
        iconUrl: `data:image/svg+xml;base64,${btoa(svg)}`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
    });
};

const priorityIcons = {
    High: createMarkerIcon('hsl(var(--destructive))'), // Red
    Medium: createMarkerIcon('hsl(var(--chart-5))'),   // Yellow
    Low: createMarkerIcon('hsl(var(--primary))'),      // Blue
    default: createMarkerIcon('hsl(var(--muted-foreground))'), // Gray
};

interface ComplaintMapProps {
    complaints: Complaint[];
}

export default function ComplaintMap({ complaints }: ComplaintMapProps) {
    const router = useRouter();

    const complaintsWithCoords = useMemo(() => {
        return complaints.filter(c => c.coordinates && c.coordinates.lat && c.coordinates.lng);
    }, [complaints]);

    const defaultCenter: [number, number] = [28.6139, 77.2090]; // Delhi, India

    return (
        <MapContainer center={defaultCenter} zoom={10} scrollWheelZoom={true} className="rounded-lg border">
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {complaintsWithCoords.map((complaint) => {
                const icon = priorityIcons[complaint.priority || 'default'] || priorityIcons.default;
                return (
                    <Marker
                        key={complaint.id}
                        position={[complaint.coordinates!.lat, complaint.coordinates!.lng]}
                        icon={icon}
                    >
                        <Popup>
                            <div className="space-y-2">
                                <h3 className="font-bold text-sm">{complaint.title}</h3>
                                <p className="text-xs">
                                    <Badge variant="outline" className="mr-2">#{complaint.applicationNumber}</Badge>
                                    <Badge variant="secondary">{complaint.status}</Badge>
                                </p>
                                <Button
                                    size="sm"
                                    className="w-full"
                                    onClick={() => router.push(`/dept_admin/complaints/view/${complaint.id}`)}
                                >
                                    View Details
                                </Button>
                            </div>
                        </Popup>
                    </Marker>
                );
            })}
        </MapContainer>
    );
}
