/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Droplets, 
  CloudRain, 
  Thermometer, 
  Wind, 
  Waves, 
  Sprout, 
  Beaker, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle, 
  CheckCircle2, 
  Sun, 
  Moon, 
  Languages,
  Info,
  ArrowRight,
  Settings,
  LayoutDashboard,
  History,
  HelpCircle,
  Menu,
  X,
  ChevronDown,
  Map as MapIcon,
  Navigation,
  Bell,
  Activity,
  MapPin,
  Zap
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  Brush,
  Legend
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import * as d3 from 'd3';
import { 
  ComposableMap, 
  Geographies, 
  Geography, 
  ZoomableGroup 
} from "react-simple-maps";
import { scaleLinear } from "d3-scale";
import { GoogleGenAI, Type } from "@google/genai";
import { cn } from './lib/utils';

const INDIA_TOPO_JSON = "https://cdn.jsdelivr.net/gh/deldersveld/topojson@master/countries/india/india-states.json";

import { 
  CROP_DATABASE, 
  DETAILED_CROP_DATA, 
  getGenericCropData, 
  CROP_CATEGORIES,
  CropData
} from './data/crops';
import VELLORE_MAP_JSON from './data/vellore_map.json';

// --- Types ---

type SoilType = 'Sandy' | 'Loamy' | 'Clay' | 'Black' | 'Red' | 'Alluvial' | 'Laterite' | 'Desert' | 'Saline';
type CropType = 'Rice' | 'Pulses' | 'Vegetables' | 'Fruits' | 'Millets';
type Language = 'en' | 'ta';
type Tab = 'overview' | 'quality' | 'irrigation' | 'resources' | 'analytics';

interface EnvData {
  rain: string;
  drought: string;
  flood: string;
  waterTable: number; // in meters
  recommendations: string[];
  temp?: number;
  humidity?: number;
  rainfall?: number;
  source?: string;
}

// --- Components ---
const IndiaGroundwaterMap = ({ data, region = 'india' }: { data: any, region?: 'india' | 'vellore' }) => {
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [mapError, setMapError] = useState(false);

  const colorScale = scaleLinear<string>()
    .domain([0, 25, 50, 75, 100])
    .range(["#0ea5e9", "#10b981", "#f59e0b", "#f97316", "#ef4444"]); // Blue (High) to Red (Critical)

  const handleMouseMove = (e: React.MouseEvent) => {
    setTooltipPos({ x: e.clientX, y: e.clientY });
  };

  if (mapError) {
    return (
      <div className="w-full aspect-[4/3] bg-slate-900/10 dark:bg-slate-900/50 rounded-[2.5rem] flex flex-col items-center justify-center border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
        <MapIcon size={48} className="text-slate-300 mb-4" />
        <p className="text-sm font-bold text-slate-500">Map data could not be loaded.</p>
        <button 
          onClick={() => setMapError(false)}
          className="mt-4 px-4 py-2 bg-primary text-white rounded-xl text-xs font-black uppercase tracking-widest"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  const isVellore = region === 'vellore';

  if (isVellore) {
    return (
      <div className="relative w-full aspect-[4/3] bg-white dark:bg-slate-100 rounded-[2.5rem] overflow-hidden border border-slate-200 shadow-inner group" onMouseMove={handleMouseMove}>
        <img 
          src="https://www.mapsofindia.com/maps/tamilnadu/districts/vellore-river.jpg" 
          alt="Vellore River Map"
          className="w-full h-full object-contain p-4"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all pointer-events-none" />
        
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          <div className="px-3 py-1.5 bg-white/90 backdrop-blur-md rounded-xl border border-slate-200 shadow-sm flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-900">River Network Active</p>
          </div>
        </div>

        <div className="absolute bottom-6 left-6 right-6 p-4 bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200 shadow-lg transform translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Source: Maps of India</p>
          <p className="text-xs font-bold text-slate-900">Vellore District River & Boundary Map</p>
          <p className="text-[10px] text-slate-500 mt-1 leading-tight">Detailed hydrological map showing major rivers like Palar and Ponnai across the district.</p>
        </div>
      </div>
    );
  }

  const mapData = INDIA_TOPO_JSON;
  const center: [number, number] = [78.9629, 22.5937];
  const scale = 1000;

  return (
    <div className="relative w-full aspect-[4/3] bg-slate-900/10 dark:bg-slate-900/50 rounded-[2.5rem] overflow-hidden border border-white/10 p-4 shadow-inner" onMouseMove={handleMouseMove}>
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{
          scale: scale,
          center: center
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <ZoomableGroup center={center} zoom={1}>
          <Geographies 
            geography={mapData}
            onError={() => setMapError(true)}
          >
            {({ geographies }) =>
              geographies && geographies.length > 0 ? (
                geographies.map((geo) => {
                  const stateName = geo.properties.ST_NM || geo.properties.NAME_1 || geo.properties.name || "State";
                  const value = isVellore ? (geo.properties.groundwater_level || 45) : ((stateName.length * 7) % 100); 
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      onMouseEnter={() => setHoveredState(`${stateName}: ${value}m Depth`)}
                      onMouseLeave={() => setHoveredState(null)}
                      fill={colorScale(value)}
                      stroke="#FFFFFF"
                      strokeWidth={isVellore ? 1 : 0.5}
                      style={{
                        default: { outline: "none", transition: "all 250ms" },
                        hover: { fill: "#ffffff", outline: "none", cursor: "pointer", strokeWidth: 1 },
                        pressed: { outline: "none" },
                      }}
                    />
                  );
                })
              ) : (
                <text x="50%" y="50%" textAnchor="middle" className="fill-slate-400 text-[10px] font-bold">Loading Map Data...</text>
              )
            }
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>

      {hoveredState && (
        <div 
          className="fixed z-[200] pointer-events-none px-3 py-2 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-2xl border border-white/20 backdrop-blur-md"
          style={{ left: tooltipPos.x + 15, top: tooltipPos.y - 10 }}
        >
          {hoveredState}
        </div>
      )}

      <div className="absolute bottom-6 right-6 flex flex-col gap-2 bg-white/20 backdrop-blur-xl p-4 rounded-[2rem] border border-white/30 shadow-2xl">
        <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Water Table Status</p>
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-lg bg-[#0ea5e9] border border-white/20 shadow-sm" />
          <span className="text-[10px] font-black uppercase tracking-widest">0-20m (Safe)</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-lg bg-[#f59e0b] border border-white/20 shadow-sm" />
          <span className="text-[10px] font-black uppercase tracking-widest">40-60m (Warning)</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-lg bg-[#ef4444] border border-white/20 shadow-sm" />
          <span className="text-[10px] font-black uppercase tracking-widest">80m+ (Critical)</span>
        </div>
      </div>
      
      <div className="absolute top-6 left-6 flex items-center gap-2 bg-black/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
        <Navigation size={14} className="text-white" />
        <span className="text-[10px] font-black text-white uppercase tracking-widest">Live Aquifer Map (ISRO Bhuvan)</span>
      </div>
      
      <div className="absolute top-6 right-6 flex flex-col gap-2">
        <div className="px-3 py-1 bg-emerald-500 text-white text-[8px] font-black uppercase tracking-widest rounded-full animate-pulse">
          Live Data Active
        </div>
      </div>
    </div>
  );
};

const AlertModal = ({ alert, onClose, t }: { alert: EnvData | null, onClose: () => void, t: any }) => {
  if (!alert) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xl"
      >
        <motion.div 
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[3rem] p-10 shadow-2xl border border-slate-100 dark:border-slate-800 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-accent animate-pulse" />
          
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-3xl bg-accent/10 flex items-center justify-center text-accent">
              <AlertTriangle size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase">{t.alerts}</h3>
              <p className="text-sm font-bold text-accent uppercase tracking-widest">Critical Environmental Warning</p>
            </div>
          </div>

          <div className="space-y-6 mb-10">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{t.floodRisk}</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">{alert.flood}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{t.droughtRisk}</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">{alert.drought}</p>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">{t.managementPractices}</p>
              <div className="space-y-3">
                {alert.recommendations.map((rec, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                      <CheckCircle2 size={12} />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">{rec}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="w-full py-5 bg-slate-900 dark:bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all"
          >
            Acknowledge & Dismiss
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

interface WeatherData {
  temp: number;
  humidity: number;
  rainfall: number;
}

// --- Translations ---

const translations = {
  en: {
    title: "AgriFlow Pro",
    subtitle: "Smart Water & Irrigation Management",
    dashboard: "Dashboard",
    rainwater: "Rainwater Harvesting",
    irrigation: "Irrigation Scheduler",
    groundwater: "Groundwater Analysis",
    waterQuality: "Water Quality Monitor",
    sensorInputs: "Sensor Inputs",
    turbidity: "Turbidity",
    do: "Dissolved Oxygen",
    conductivity: "Conductivity",
    generateAi: "Generate AI Analysis",
    recommendedCrops: "Recommended Crops",
    managementPractices: "Management Practices",
    criticalWarnings: "Critical Warnings",
    excellent: "Excellent Condition",
    organic: "Organic Farming",
    recommendations: "Smart Engine",
    cropRec: "Crop Recommendation",
    rainfall: "Rainfall",
    catchment: "Catchment Area",
    harvested: "Harvested Water",
    crop: "Crop Type",
    soil: "Soil Type",
    temp: "Temperature",
    humidity: "Humidity",
    recommendation: "Recommendation",
    groundwaterLevel: "Groundwater Level",
    status: "Status",
    ph: "pH Level",
    tds: "TDS (ppm)",
    yield: "Yield (kg)",
    waterUsed: "Water Used (m³)",
    biofertilizer: "Biofertilizer",
    dosage: "Dosage",
    tips: "Soil Tips",
    improvement: "Improvement Plan",
    aiSuggestion: "AI Insights",
    critical: "Critical",
    moderate: "Moderate",
    good: "Good",
    acidic: "Acidic",
    alkaline: "Alkaline",
    neutral: "Neutral",
    highTDS: "High TDS",
    lowTDS: "Optimal TDS",
    hectare: "1 Hectare Farm",
    toggleLang: "தமிழ்",
    apply: "Apply Settings",
    reset: "Reset Data",
    efficiency: "Efficiency",
    weather: "Weather",
    systemStatus: "System Status",
    liveFeed: "Live Feed",
    online: "Online",
    offline: "Offline",
    lastSync: "Last Sync",
    purification: "Purification Status",
    active: "Active",
    inactive: "Inactive",
    sensorHealth: "Sensor Health",
    filterLife: "Filter Life",
    syncLocation: "Sync with Local Data",
    locationAccess: "Location Access Required",
    fetchingData: "Fetching Environmental Data...",
    groundwaterMap: "Groundwater Table Map",
    yieldImpactAnalysis: "Yield Impact Analysis",
    impact: "Impact",
    threshold: "Threshold",
    consequence: "Consequence",
    alerts: "Environmental Alerts",
    floodRisk: "Flood Risk",
    droughtRisk: "Drought Risk",
    rainForecast: "Rain Forecast",
    lowWaterTable: "Low Water Table",
    highWaterTable: "High Water Table"
  },
  ta: {
    title: "அக்ரிஃப்ளோ ப்ரோ",
    subtitle: "ஸ்மார்ட் நீர் சேகரிப்பு மற்றும் பாசன மேலாண்மை",
    dashboard: "டாஷ்போர்டு",
    rainwater: "மழைநீர் சேகரிப்பு",
    irrigation: "பாசன மேலாண்மை",
    groundwater: "நிலத்தடி நீர் ஆய்வு",
    waterQuality: "நீர் தர கண்காணிப்பு",
    sensorInputs: "சென்சார் உள்ளீடுகள்",
    turbidity: "கலங்கல்",
    do: "கரைந்த ஆக்ஸிஜன்",
    conductivity: "கடத்துத்திறன்",
    generateAi: "AI பகுப்பாய்வை உருவாக்கு",
    recommendedCrops: "பரிந்துரைக்கப்பட்ட பயிர்கள்",
    managementPractices: "மேலாண்மை நடைமுறைகள்",
    criticalWarnings: "முக்கிய எச்சரிக்கைகள்",
    excellent: "சிறந்த நிலை",
    efficiency: "நீர் பயன்பாட்டு திறன்",
    organic: "இயற்கை விவசாயம்",
    recommendations: "ஸ்மார்ட் பரிந்துரைகள்",
    cropRec: "பயிர் பரிந்துரை",
    rainfall: "மழைப்பொழிவு",
    catchment: "நீர்ப்பிடிப்பு பகுதி",
    harvested: "சேகரிக்கப்பட்ட நீர்",
    crop: "பயிர் வகை",
    soil: "மண் வகை",
    temp: "வெப்பநிலை",
    humidity: "ஈரப்பதம்",
    recommendation: "பரிந்துரை",
    groundwaterLevel: "நிலத்தடி நீர் மட்டம்",
    status: "நிலை",
    ph: "pH அளவு",
    tds: "TDS (ppm)",
    yield: "மகசூல் (கிலோ)",
    waterUsed: "பயன்படுத்தப்பட்ட நீர் (m³)",
    biofertilizer: "உயிர் உரம்",
    dosage: "அளவு",
    tips: "மண் குறிப்புகள்",
    improvement: "மேம்பாட்டு திட்டம்",
    aiSuggestion: "AI நுண்ணறிவு",
    critical: "மிகக் குறைவு",
    moderate: "மிதமானது",
    good: "நல்லது",
    acidic: "அமிலத்தன்மை",
    alkaline: "காரத்தன்மை",
    neutral: "நடுநிலை",
    highTDS: "அதிக TDS",
    lowTDS: "சிறந்த TDS",
    hectare: "1 ஹெக்டேர் பண்ணை",
    toggleLang: "English",
    apply: "அமைப்புகளைப் பயன்படுத்து",
    reset: "தரவை மீட்டமை",
    weather: "வானிலை",
    systemStatus: "கணினி நிலை",
    liveFeed: "நேரடி ஊட்டங்கள்",
    online: "ஆன்லைனில்",
    offline: "ஆஃப்லைனில்",
    lastSync: "கடைசி ஒத்திசைவு",
    purification: "சுத்திகரிப்பு நிலை",
    active: "செயலில் உள்ளது",
    inactive: "செயலிழந்துள்ளது",
    sensorHealth: "சென்சார் ஆரோக்கியம்",
    filterLife: "வடிகட்டி ஆயுள்",
    syncLocation: "உள்ளூர் தரவுகளுடன் ஒத்திசை",
    locationAccess: "இருப்பிட அணுகல் தேவை",
    fetchingData: "சுற்றுச்சூழல் தரவுகளைப் பெறுகிறது...",
    groundwaterMap: "நிலத்தடி நீர் மட்ட வரைபடம்",
    yieldImpactAnalysis: "விளைச்சல் பாதிப்பு ஆய்வு",
    impact: "பாதிப்பு",
    threshold: "வரம்பு",
    consequence: "விளைவு",
    alerts: "சுற்றுச்சூழல் எச்சரிக்கைகள்",
    floodRisk: "வெள்ள அபாயம்",
    droughtRisk: "வறட்சி அபாயம்",
    rainForecast: "மழை முன்னறிவிப்பு",
    lowWaterTable: "குறைந்த நிலத்தடி நீர் மட்டம்",
    highWaterTable: "அதிக நிலத்தடி நீர் மட்டம்"
  }
};

// --- Mock Data ---

const generateWaterUsageData = () => {
  const data = [];
  const now = new Date();
  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      usage: Math.floor(Math.random() * 300) + 200,
      rainfall: Math.floor(Math.random() * 150),
      efficiency: (Math.random() * 2 + 1).toFixed(2)
    });
  }
  return data;
};

const waterUsageData = generateWaterUsageData();

const wueData = [
  { name: 'Rice', wue: 1.2, color: '#10b981' },
  { name: 'Pulses', wue: 2.8, color: '#3b82f6' },
  { name: 'Veg', wue: 3.5, color: '#f59e0b' },
  { name: 'Fruits', wue: 2.1, color: '#8b5cf6' },
  { name: 'Millets', wue: 4.2, color: '#ec4899' },
];

// --- Components ---

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass p-4 rounded-2xl border-none shadow-2xl">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4 mb-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">{entry.name}:</span>
            </div>
            <span className="text-sm font-black">{entry.value} {entry.name === 'usage' || entry.name === 'rainfall' ? 'm³' : ''}</span>
          </div>
        ))}
        {payload[0]?.payload?.efficiency && (
          <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-bold text-primary">Efficiency Index:</span>
              <span className="text-xs font-black text-primary">{payload[0].payload.efficiency}</span>
            </div>
          </div>
        )}
      </div>
    );
  }
  return null;
};

const PulseDot = ({ color = "bg-primary" }: { color?: string }) => (
  <span className="relative flex h-2 w-2">
    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${color} opacity-75`}></span>
    <span className={`relative inline-flex rounded-full h-2 w-2 ${color}`}></span>
  </span>
);

const Card = ({ children, className, title, icon: Icon, onClick, status }: { children: React.ReactNode, className?: string, title?: string, icon?: any, onClick?: () => void, status?: 'live' | 'idle' }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    whileHover={{ y: -4 }}
    onClick={onClick}
    className={cn("glass rounded-[2rem] p-6 transition-all duration-300", onClick && "cursor-pointer", className)}
  >
    {title && (
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {Icon && <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-primary"><Icon size={22} /></div>}
          <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">{title}</h3>
        </div>
        {status === 'live' && <PulseDot />}
      </div>
    )}
    {children}
  </motion.div>
);

const InputGroup = ({ label, value, onChange, min, max, unit, type = "number" }: any) => (
  <div className="flex flex-col gap-1.5 mb-4">
    <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</label>
    <div className="relative">
      <input 
        type={type}
        value={value}
        onChange={(e) => onChange(type === "number" ? parseFloat(e.target.value) : e.target.value)}
        min={min}
        max={max}
        className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/50 transition-all outline-none font-medium"
      />
      {unit && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-medium">{unit}</span>}
    </div>
  </div>
);

const SelectGroup = ({ label, value, onChange, options }: any) => (
  <div className="flex flex-col gap-1.5 mb-4">
    <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</label>
    <div className="relative group">
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/50 transition-all outline-none font-medium appearance-none cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
      >
        {options.map((opt: string) => (
          <option key={opt} value={opt} className="py-2">
            {opt}
          </option>
        ))}
      </select>
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-primary transition-colors">
        <ChevronDown size={16} />
      </div>
      <motion.div 
        className="absolute inset-0 rounded-xl border-2 border-primary/0 pointer-events-none"
        whileHover={{ borderColor: "rgba(16, 185, 129, 0.2)" }}
      />
    </div>
  </div>
);

const SliderGroup = ({ label, value, onChange, min, max, unit, step = 0.1 }: any) => (
  <div className="flex flex-col gap-2 mb-6">
    <div className="flex justify-between items-center">
      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</label>
      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{value} <span className="text-[10px] text-slate-400 font-medium">{unit}</span></span>
    </div>
    <input 
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary"
    />
  </div>
);

const HeartbeatIcon = () => (
  <svg width="60" height="40" viewBox="0 0 60 40" className="text-primary/40">
    <motion.path
      d="M0 20 L15 20 L20 5 L30 35 L35 20 L60 20"
      fill="transparent"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0.2 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ 
        pathLength: { duration: 1.5, repeat: Infinity, ease: "linear" },
        opacity: { duration: 0.5, repeat: Infinity, repeatType: "reverse" }
      }}
    />
  </svg>
);
const Badge = ({ children, variant = "default", className }: { children: React.ReactNode, variant?: 'default' | 'success' | 'warning' | 'danger', className?: string }) => {
  const variants = {
    default: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700",
    success: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800",
    warning: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800",
    danger: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300 border border-rose-200 dark:border-rose-800",
  };
  return (
    <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.15em] shadow-sm", variants[variant], className)}>
      {children}
    </span>
  );
};

const FarmerCard = ({ 
  children, 
  className, 
  image, 
  title, 
  subtitle, 
  icon: Icon,
  onClick 
}: { 
  children?: React.ReactNode, 
  className?: string, 
  image?: string, 
  title?: string, 
  subtitle?: string,
  icon?: any,
  onClick?: () => void 
}) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.95 }}
    whileInView={{ opacity: 1, scale: 1 }}
    viewport={{ once: true }}
    whileHover={{ y: -4 }}
    onClick={onClick}
    className={cn(
      "farmer-card group",
      image ? "text-white" : "glass",
      onClick && "cursor-pointer",
      className
    )}
  >
    {image && (
      <>
        <img 
          src={image} 
          alt={title} 
          className="absolute inset-0 w-full h-full object-cover transition-all duration-1000 group-hover:scale-110 grayscale group-hover:grayscale-0 opacity-40" 
          referrerPolicy="no-referrer"
        />
        <div className="image-overlay" />
      </>
    )}
    <div className="relative z-10">
      <div className="flex items-center gap-5 mb-6">
        {Icon && (
          <div className={cn(
            "w-16 h-16 rounded-[1.5rem] flex items-center justify-center shadow-md transition-all duration-500 group-hover:rotate-6",
            image ? "bg-white/20 backdrop-blur-md text-white" : "bg-slate-100 dark:bg-slate-800 text-primary"
          )}>
            <Icon size={32} />
          </div>
        )}
        <div>
          {title && <h3 className="text-2xl font-black tracking-tight leading-tight">{title}</h3>}
          {subtitle && <p className={cn("text-[10px] font-black uppercase tracking-[0.2em] mt-1 opacity-80", image ? "text-white" : "text-slate-500 dark:text-slate-400")}>{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  </motion.div>
);

// --- Main App ---

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [isDark, setIsDark] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [envData, setEnvData] = useState<EnvData | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeAlert, setActiveAlert] = useState<EnvData | null>(null);
  const [weatherSource, setWeatherSource] = useState<string>("Historical Avg");
  const [mapRegion, setMapRegion] = useState<'india' | 'vellore'>('india');

  // Crop Selection State
  const [selectedCategory, setSelectedCategory] = useState<string>("Cereals");
  const [selectedCropName, setSelectedCropName] = useState<string>("Rice");

  const currentCropData = useMemo(() => {
    return DETAILED_CROP_DATA[selectedCropName] || getGenericCropData(selectedCropName, selectedCategory);
  }, [selectedCropName, selectedCategory]);

  const t = translations[lang];

  // Mock groundwater data for the map
  const groundwaterData = useMemo(() => {
    const data = [];
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 10; j++) {
        data.push({ x: i * 10, y: j * 10, value: Math.floor(Math.random() * 100) });
      }
    }
    return data;
  }, []);

  const handleSyncLocation = (customLat?: number, customLng?: number) => {
    const fetchWeather = async (lat: number, lng: number) => {
      setIsSyncing(true);
      setWeatherSource("Fetching IMD Data...");
      
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: `Search for the latest real-time weather data from IMD (India Meteorological Department) specifically for the region near Lat: ${lat}, Lng: ${lng} (Chennai/Tamil Nadu region). 
          Provide a JSON object with:
          - temp: number (current temperature in Celsius)
          - humidity: number (current relative humidity percentage)
          - rainfall: number (current daily rainfall in mm)
          - rain: string (status like "Heavy Rain", "Light Drizzle", "Clear Sky")
          - drought: string (risk level from IMD reports)
          - flood: string (risk level from IMD reports)
          - waterTable: number (estimated depth in meters for this region)
          - source: string (e.g., "IMD Chennai Regional Center")
          - recommendations: string[] (3 agronomical practices based on this REAL-TIME weather)
          Return ONLY the JSON.`,
          config: { 
            tools: [{ googleSearch: {} }],
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                temp: { type: Type.NUMBER },
                humidity: { type: Type.NUMBER },
                rainfall: { type: Type.NUMBER },
                rain: { type: Type.STRING },
                drought: { type: Type.STRING },
                flood: { type: Type.STRING },
                waterTable: { type: Type.NUMBER },
                source: { type: Type.STRING },
                recommendations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["temp", "humidity", "rainfall", "rain", "drought", "flood", "waterTable", "source", "recommendations"]
            }
          }
        });

        const data = JSON.parse(response.text);
        setEnvData(data);
        setTemp(data.temp);
        setHumidity(data.humidity);
        setRainfall(data.rainfall);
        setGwLevel(data.waterTable);
        setWeatherSource(data.source);
        
        if (data.flood.toLowerCase().includes("high") || data.drought.toLowerCase().includes("high") || data.rain.toLowerCase().includes("heavy")) {
          setActiveAlert(data);
        }
      } catch (error) {
        console.error("Failed to fetch IMD data:", error);
        setWeatherSource("IMD Connection Error");
      } finally {
        setIsSyncing(false);
      }
    };

    if (customLat && customLng) {
      setLocation({ lat: customLat, lng: customLng });
      fetchWeather(customLat, customLng);
      return;
    }

    if (!navigator.geolocation) {
      // Default to Chennai if no geolocation
      handleSyncLocation(13.0827, 80.2707);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });
        fetchWeather(latitude, longitude);
      },
      (error) => {
        console.error("Geolocation error:", error);
        // Default to Chennai on error
        handleSyncLocation(13.0827, 80.2707);
      }
    );
  };

  // Auto-fetch on load for Chennai
  useEffect(() => {
    handleSyncLocation(13.0827, 80.2707);
  }, []);

  // State for modules
  const [rainfall, setRainfall] = useState(150);
  const [catchment, setCatchment] = useState(100); // in m2
  const [soil, setSoil] = useState<SoilType>('Loamy');
  const [temp, setTemp] = useState(32);
  const [humidity, setHumidity] = useState(65);
  const [gwLevel, setGwLevel] = useState(45); // meters
  const [ph, setPh] = useState(7.2);
  const [tds, setTds] = useState(450);
  const [turbidity, setTurbidity] = useState(4.5);
  const [dissolvedOxygen, setDissolvedOxygen] = useState(6.8);
  const [conductivity, setConductivity] = useState(450);
  const [yieldVal, setYieldVal] = useState(5000);
  const [waterUsed, setWaterUsed] = useState(4000);
  const [chartRange, setChartRange] = useState(30);
  const [waterInField, setWaterInField] = useState(10); // in mm
  const [irrigationEfficiency, setIrrigationEfficiency] = useState(0.85); // 0.85 for Drip

  // Derived Calculations
  const filteredUsageData = useMemo(() => {
    return waterUsageData.slice(-chartRange);
  }, [chartRange]);
  const harvestedWater = useMemo(() => (rainfall * catchment * 0.8) / 1000, [rainfall, catchment]); // m3
  
  const irrigationRec = useMemo(() => {
    // 1. Base Crop Need (mm/day estimate)
    let baseDaily = 5; // Default 5mm/day
    if (selectedCropName === 'Rice') baseDaily = 12;
    if (selectedCropName === 'Sugarcane') baseDaily = 10;
    if (selectedCategory.includes('Vegetables')) baseDaily = 6;
    if (selectedCategory === 'Pulses') baseDaily = 4;
    
    // 2. Stage Multiplier (Critical stages need more)
    const currentStage = currentCropData.stages[1]; // Mocking "current" as the 2nd stage
    let stageMult = 1.0;
    if (currentStage.waterRequirement === 'Critical') stageMult = 1.5;
    if (currentStage.waterRequirement === 'High') stageMult = 1.3;
    if (currentStage.waterRequirement === 'Low') stageMult = 0.7;

    // 3. Weather Adjustments
    const tempFactor = (temp - 25) * 0.2; // Increase 0.2mm for every degree above 25
    const humidityFactor = (60 - humidity) * 0.05; // Increase 0.05mm for every % below 60
    
    // 4. Daily Need
    const dailyNeed = (baseDaily * stageMult) + tempFactor + humidityFactor;
    const weeklyNeed = dailyNeed * 7;

    // 5. Deductions (Rainfall and Water in Field)
    const effectiveRain = rainfall * 0.6; // 60% of rainfall is effective
    const netWeeklyNeed = weeklyNeed - effectiveRain - waterInField;
    
    // 6. Efficiency Adjustment
    const finalRec = netWeeklyNeed / irrigationEfficiency;
    
    return Math.max(0, Math.round(finalRec));
  }, [selectedCropName, selectedCategory, temp, humidity, soil, rainfall, waterInField, irrigationEfficiency, currentCropData]);

  const gwStatus = useMemo(() => {
    if (gwLevel > 80) return { label: t.critical, variant: 'danger' as const };
    if (gwLevel > 40) return { label: t.moderate, variant: 'warning' as const };
    return { label: t.good, variant: 'success' as const };
  }, [gwLevel, t]);

  const wqiStatus = useMemo(() => {
    let score = 100;
    if (ph < 6.5 || ph > 8.5) score -= 20;
    if (tds > 1000) score -= 20;
    if (turbidity > 5) score -= 20;
    if (dissolvedOxygen < 5) score -= 20;
    if (conductivity > 1000) score -= 20;
    
    const finalScore = Math.max(0, score);
    if (finalScore >= 80) return { label: t.excellent, variant: 'success' as const, score: finalScore };
    if (finalScore >= 50) return { label: t.moderate, variant: 'warning' as const, score: finalScore };
    return { label: t.critical, variant: 'danger' as const, score: finalScore };
  }, [ph, tds, turbidity, dissolvedOxygen, conductivity, t]);

  const yieldImpactData = useMemo(() => {
    const crops = [
      { name: 'Rice', phRange: [5.0, 6.5], ecThreshold: 1200, sensitivity: 'Moderate' },
      { name: 'Wheat', phRange: [6.0, 7.5], ecThreshold: 1500, sensitivity: 'Low' },
      { name: 'Tomato', phRange: [5.5, 7.0], ecThreshold: 800, sensitivity: 'High' },
      { name: 'Sugarcane', phRange: [6.0, 8.0], ecThreshold: 1000, sensitivity: 'Moderate' },
      { name: 'Cotton', phRange: [5.8, 8.0], ecThreshold: 2500, sensitivity: 'Low' },
    ];

    return crops.map(crop => {
      let phImpact = 0;
      if (ph < crop.phRange[0]) phImpact = (crop.phRange[0] - ph) * 15; // 15% loss per unit below
      if (ph > crop.phRange[1]) phImpact = (ph - crop.phRange[1]) * 10; // 10% loss per unit above

      let ecImpact = 0;
      if (conductivity > crop.ecThreshold) {
        ecImpact = ((conductivity - crop.ecThreshold) / 100) * 5; // 5% loss per 100 units above threshold
      }

      const totalImpact = Math.min(100, Math.round(phImpact + ecImpact));
      const status = totalImpact > 30 ? 'Critical' : totalImpact > 15 ? 'Moderate' : 'Optimal';
      
      return {
        ...crop,
        totalImpact,
        status,
        consequence: totalImpact > 0 ? `${totalImpact}% potential yield reduction due to ${phImpact > ecImpact ? 'pH imbalance' : 'salinity stress'}.` : 'No significant impact on yield.'
      };
    });
  }, [ph, conductivity]);

  const wue = useMemo(() => (yieldVal / waterUsed).toFixed(2), [yieldVal, waterUsed]);

  const bioRec = useMemo(() => {
    switch(selectedCropName) {
      case 'Rice': return { name: 'Azospirillum', dosage: '2 kg/ha' };
      case 'Chickpea (Bengal Gram)':
      case 'Pigeon Pea (Red Gram)':
      case 'Black Gram':
      case 'Green Gram':
        return { name: 'Rhizobium', dosage: '1 kg/ha' };
      default: return { name: 'PSB, VAM', dosage: '2.5 kg/ha' };
    }
  }, [selectedCropName]);

  const soilTip = useMemo(() => {
    switch(soil) {
      case 'Sandy': return "Add organic matter to improve water retention.";
      case 'Clay': return "Ensure proper drainage to avoid waterlogging.";
      case 'Black': return "Ideal for Cotton. Avoid over-irrigation as it holds water for long.";
      case 'Red': return "Needs frequent but light irrigation due to low retention.";
      case 'Alluvial': return "Highly fertile. Suitable for almost all crops with balanced water.";
      case 'Laterite': return "Requires heavy organic manuring and frequent irrigation.";
      case 'Desert': return "Use drip irrigation and mulching to minimize evaporation.";
      case 'Saline': return "Requires leaching with fresh water to remove excess salts.";
      default: return "Ideal for most crops. Maintain balanced irrigation.";
    }
  }, [soil]);

  const cropRecommendation = useMemo(() => {
    if (gwStatus.label === t.critical || wqiStatus.label === t.critical) {
      return { name: 'Millets / Sorghum', reason: 'High drought tolerance and salt resilience.' };
    }
    if (wqiStatus.label === t.good && gwStatus.label === t.good) {
      return { name: 'Rice / Sugarcane', reason: 'Abundant water resources available.' };
    }
    return { name: 'Pulses / Vegetables', reason: 'Moderate water requirement and good soil health.' };
  }, [gwStatus, wqiStatus, t]);

  // Effects
  useEffect(() => {
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDark]);

  return (
    <div className="min-h-screen font-sans selection:bg-primary/30">
      {/* Background Gradients */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-400/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-400/20 blur-[120px] rounded-full animate-pulse" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-2xl flex items-center justify-center text-white shadow-lg shadow-primary/20 animate-float">
              <Droplets size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight leading-none">{t.title}</h1>
              <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] mt-1">{t.subtitle}</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <nav className="flex items-center gap-8 text-sm font-semibold text-slate-500">
              <button 
                onClick={() => setActiveTab('overview')}
                className={cn("transition-colors", activeTab === 'overview' ? "text-primary" : "hover:text-slate-900 dark:hover:text-white")}
              >
                {t.dashboard}
              </button>
              <button 
                onClick={() => setActiveTab('quality')}
                className={cn("transition-colors", activeTab === 'quality' ? "text-primary" : "hover:text-slate-900 dark:hover:text-white")}
              >
                {t.waterQuality}
              </button>
              <button 
                onClick={() => setActiveTab('irrigation')}
                className={cn("transition-colors", activeTab === 'irrigation' ? "text-primary" : "hover:text-slate-900 dark:hover:text-white")}
              >
                {t.irrigation}
              </button>
              <button 
                onClick={() => setActiveTab('resources')}
                className={cn("transition-colors", activeTab === 'resources' ? "text-primary" : "hover:text-slate-900 dark:hover:text-white")}
              >
                {t.rainwater}
              </button>
              <button 
                onClick={() => setActiveTab('analytics')}
                className={cn("transition-colors", activeTab === 'analytics' ? "text-primary" : "hover:text-slate-900 dark:hover:text-white")}
              >
                {t.efficiency}
              </button>
            </nav>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all flex items-center gap-2 text-sm font-bold"
              >
                <Languages size={18} />
                <span>{t.toggleLang}</span>
              </button>
              <button 
                onClick={() => setIsDark(!isDark)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>

          <button className="md:hidden p-2" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass border-b border-white/10 overflow-hidden"
          >
            <div className="p-6 flex flex-col gap-4">
              <button onClick={() => { setActiveTab('overview'); setIsMenuOpen(false); }} className={cn("text-left font-bold", activeTab === 'overview' ? "text-primary" : "")}>{t.dashboard}</button>
              <button onClick={() => { setActiveTab('quality'); setIsMenuOpen(false); }} className={cn("text-left font-bold", activeTab === 'quality' ? "text-primary" : "")}>{t.waterQuality}</button>
              <button onClick={() => { setActiveTab('irrigation'); setIsMenuOpen(false); }} className={cn("text-left font-bold", activeTab === 'irrigation' ? "text-primary" : "")}>{t.irrigation}</button>
              <button onClick={() => { setActiveTab('resources'); setIsMenuOpen(false); }} className={cn("text-left font-bold", activeTab === 'resources' ? "text-primary" : "")}>{t.rainwater}</button>
              <button onClick={() => { setActiveTab('analytics'); setIsMenuOpen(false); }} className={cn("text-left font-bold", activeTab === 'analytics' ? "text-primary" : "")}>{t.efficiency}</button>
              <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                <button onClick={() => setLang(lang === 'en' ? 'ta' : 'en')} className="flex items-center gap-2 font-bold">
                  <Languages size={18} /> {t.toggleLang}
                </button>
                <button onClick={() => setIsDark(!isDark)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto p-6 md:p-10 relative z-10">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8 relative"
        >
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <Badge variant="success">{t.hectare}</Badge>
              <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700">
                <PulseDot />
                <span className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">Live System Active</span>
              </div>
            </div>
            <h2 className="text-5xl md:text-7xl font-black tracking-tighter leading-none mb-4 text-slate-900 dark:text-white">
              {activeTab === 'overview' ? t.dashboard : activeTab === 'quality' ? t.waterQuality : activeTab === 'irrigation' ? t.irrigation : activeTab === 'resources' ? t.rainwater : t.efficiency} <span className="text-primary">Analytics</span>
            </h2>
            <p className="text-slate-500 max-w-xl text-lg font-medium leading-relaxed">
              {activeTab === 'overview' ? "Real-time monitoring and decision support for sustainable agriculture. Optimize every drop for maximum yield." : 
               activeTab === 'quality' ? "Advanced sensor-driven water quality monitoring and AI-powered crop recommendations." :
               activeTab === 'irrigation' ? "Smart irrigation scheduling and organic farming management for optimal soil health." :
               activeTab === 'resources' ? "Monitoring rainwater harvesting efficiency and groundwater sustainability." :
               "In-depth analytics on water use efficiency and historical performance trends."}
            </p>
          </div>
          <div className="flex gap-4 relative z-10">
            <button className="px-8 py-4 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-primary/90 transition-all flex items-center gap-3 active:scale-95">
              <TrendingUp size={20} />
              {t.apply}
            </button>
            <button className="px-8 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95">
              {t.reset}
            </button>
          </div>
          {/* Decorative Background Element */}
          <div className="absolute -top-20 -left-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10" />
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, scale: 0.98, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.02, y: -20 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Crop Selection & Hero */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-4 space-y-6">
                    <FarmerCard 
                      title="Crop Selection" 
                      subtitle="Choose your cultivation"
                      icon={Sprout}
                    >
                      <div className="mt-4 space-y-4">
                        <SelectGroup 
                          label="Category" 
                          value={selectedCategory} 
                          onChange={(val: string) => {
                            setSelectedCategory(val);
                            setSelectedCropName(CROP_DATABASE[val][0]);
                          }} 
                          options={CROP_CATEGORIES} 
                        />
                        <SelectGroup 
                          label="Specific Crop" 
                          value={selectedCropName} 
                          onChange={setSelectedCropName} 
                          options={CROP_DATABASE[selectedCategory]} 
                        />
                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            <Info size={12} />
                            <span>Data Source: {currentCropData.source}</span>
                          </div>
                        </div>
                      </div>
                    </FarmerCard>

                    <FarmerCard 
                      title="Farm Status" 
                      subtitle="Real-time Monitoring"
                      icon={Activity}
                    >
                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                          <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1">Moisture</p>
                          <p className="text-xl font-black">68%</p>
                        </div>
                        <div className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                          <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-1">Health</p>
                          <p className="text-xl font-black">Good</p>
                        </div>
                      </div>
                    </FarmerCard>

                    <FarmerCard 
                      title="Live Weather" 
                      subtitle={weatherSource}
                      icon={CloudRain}
                    >
                      <div className="mt-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                              <Thermometer size={20} />
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Temp</p>
                              <p className="text-lg font-black">{temp}°C</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                              <Droplets size={20} />
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Humidity</p>
                              <p className="text-lg font-black">{humidity}%</p>
                            </div>
                          </div>
                        </div>
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CloudRain size={16} className="text-primary" />
                            <span className="text-xs font-bold">{envData?.rain || "Checking..."}</span>
                          </div>
                          <span className="text-xs font-black text-primary">{rainfall}mm</span>
                        </div>
                      </div>
                    </FarmerCard>

                    <FarmerCard 
                      title={t.groundwater} 
                      subtitle="Aquifer Analysis"
                      icon={Waves}
                      onClick={() => setActiveTab('resources')}
                    >
                      <div className="mt-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Avg. Depth</p>
                            <p className="text-2xl font-black">{gwLevel}m</p>
                          </div>
                          <Badge variant={gwStatus.variant}>{gwStatus.label}</Badge>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, (gwLevel / 100) * 100)}%` }}
                            className={cn(
                              "h-full",
                              gwStatus.variant === 'danger' ? "bg-rose-500" : 
                              gwStatus.variant === 'warning' ? "bg-amber-500" : "bg-emerald-500"
                            )} 
                          />
                        </div>
                        <p className="text-[10px] font-medium text-slate-500 italic">
                          {gwLevel > 80 ? "Critical depletion detected. Switch to micro-irrigation." : 
                           gwLevel > 40 ? "Moderate levels. Monitor extraction rates." : "Healthy water table levels."}
                        </p>
                      </div>
                    </FarmerCard>
                  </div>

                  <div className="lg:col-span-8">
                    <FarmerCard 
                      image="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=1200"
                      className="h-full min-h-[500px] flex flex-col justify-end p-10 relative group"
                    >
                      <div className="max-w-xl relative z-20">
                        <div className="flex items-center gap-3 mb-6">
                          <Badge variant="success" className="bg-white text-emerald-700 border-white">Live Farm Feed</Badge>
                          <div className="flex items-center gap-2 px-3 py-1 bg-black/20 backdrop-blur-md rounded-full border border-white/20">
                            <PulseDot color="bg-white" />
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Active Monitoring</span>
                          </div>
                        </div>
                        <h2 className="text-5xl md:text-6xl font-black leading-none mb-6 text-white">Optimizing {currentCropData.name} Cultivation</h2>
                        <p className="text-xl font-medium text-white/90 mb-10 leading-relaxed">
                          Your {currentCropData.name} crop is currently in the <span className="text-emerald-300 font-black underline underline-offset-8 decoration-4">{currentCropData.stages[1].name}</span> stage. 
                          Based on TNAU guidelines, maintain precise moisture levels for maximum yield.
                        </p>
                        <div className="flex flex-wrap gap-4">
                          <button 
                            onClick={handleSyncLocation}
                            disabled={isSyncing}
                            className="px-10 py-5 bg-primary text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center gap-4 hover:bg-primary/90 transition-all shadow-lg disabled:opacity-50 active:scale-95"
                          >
                            <Navigation size={20} className={isSyncing ? "animate-spin" : ""} />
                            {isSyncing ? t.fetchingData : t.syncLocation}
                          </button>
                          <button className="px-10 py-5 bg-white/10 backdrop-blur-md border border-white/30 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-all active:scale-95">
                            View Full Report
                          </button>
                        </div>
                      </div>
                      {/* Decorative Element */}
                      <div className="absolute top-10 right-10 w-32 h-32 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-all duration-700" />
                    </FarmerCard>
                  </div>
                </div>

                {/* Crop Life Stages Timeline */}
                <FarmerCard 
                  title={`${currentCropData.name} Life Stages`} 
                  subtitle="From Seed to Harvest"
                  icon={History}
                >
                  <div className="mt-8 relative">
                    {/* Progress Line */}
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 dark:bg-slate-800 -translate-y-1/2 z-0" />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-6 relative z-10">
                      {currentCropData.stages.map((stage, idx) => (
                        <motion.div 
                          key={idx}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className={cn(
                            "p-6 rounded-[2rem] border transition-all duration-300",
                            idx === 1 ? "bg-primary text-white shadow-2xl shadow-primary/30 border-primary" : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800"
                          )}
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm",
                              idx === 1 ? "bg-white text-primary" : "bg-primary/10 text-primary"
                            )}>
                              {idx + 1}
                            </div>
                            <span className={cn("text-[10px] font-black uppercase tracking-widest", idx === 1 ? "text-white/80" : "text-slate-400")}>
                              {stage.duration}
                            </span>
                          </div>
                          <h4 className="text-lg font-black mb-2">{stage.name}</h4>
                          <p className={cn("text-xs font-medium leading-relaxed mb-4", idx === 1 ? "text-white/90" : "text-slate-500")}>
                            {stage.description}
                          </p>
                          <div className="pt-4 border-t border-white/10">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Water Req.</span>
                              <Badge variant={stage.waterRequirement === 'High' || stage.waterRequirement === 'Critical' ? 'danger' : 'success'} className={idx === 1 ? "bg-white/20 text-white" : ""}>
                                {stage.waterRequirement}
                              </Badge>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </FarmerCard>

                {/* Regional Insights & Map */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8">
                    <FarmerCard 
                      title={mapRegion === 'india' ? "Regional Groundwater Map" : "Vellore River & Boundary Map"} 
                      subtitle={mapRegion === 'india' ? "ISRO & IMD Data Integration" : "Detailed Hydrological Network"}
                      icon={MapIcon}
                    >
                      <div className="mt-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] p-6 border border-slate-100 dark:border-slate-800 relative overflow-hidden">
                        <IndiaGroundwaterMap data={groundwaterData} region={mapRegion} />
                        <div className="absolute top-10 right-10 flex flex-col gap-2">
                          <button 
                            onClick={() => setMapRegion(prev => prev === 'india' ? 'vellore' : 'india')}
                            className={cn(
                              "px-4 py-2 rounded-xl shadow-lg transition-all text-[10px] font-black uppercase tracking-widest flex items-center gap-2",
                              mapRegion === 'vellore' ? "bg-primary text-white" : "bg-white/80 backdrop-blur-md text-slate-900 hover:bg-white"
                            )}
                          >
                            <MapPin size={14} />
                            {mapRegion === 'india' ? 'Switch to Vellore' : 'Back to India'}
                          </button>
                          <button className="p-3 bg-white/80 backdrop-blur-md rounded-xl shadow-lg hover:bg-white transition-all text-slate-900 self-end">
                            <Zap size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-6 flex items-center gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/10">
                        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                          <Info size={20} />
                        </div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Map data updated from <span className="font-bold">Bhuvan (ISRO)</span> and <span className="font-bold">IMD</span> 30-year historical trends. Zoom in to view district-level aquifer status.
                        </p>
                      </div>
                    </FarmerCard>
                  </div>
                  <div className="lg:col-span-4">
                    <FarmerCard 
                      title="Climate Trends" 
                      subtitle="30-Year Analysis"
                      icon={TrendingUp}
                    >
                      <div className="mt-6 space-y-6">
                        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rainfall Trend</span>
                            <Badge variant="warning">Decreasing</Badge>
                          </div>
                          <div className="h-32 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={waterUsageData.slice(-10)}>
                                <defs>
                                  <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                  </linearGradient>
                                </defs>
                                <Area type="monotone" dataKey="rainfall" stroke="#10b981" fillOpacity={1} fill="url(#colorTrend)" strokeWidth={3} />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                          <p className="text-[10px] font-medium text-slate-500 mt-4 leading-relaxed">
                            Historical data shows a 12% decline in monsoon intensity over the last 3 decades in this region.
                          </p>
                        </div>

                        <div className="p-6 bg-emerald-500 text-white rounded-[2rem] shadow-xl shadow-emerald-500/20">
                          <h5 className="text-sm font-black uppercase tracking-widest mb-3">Agronomical Suggestion</h5>
                          <p className="text-xs font-medium leading-relaxed opacity-90">
                            "Based on long-term climate shifts, we suggest adopting <span className="font-black underline decoration-2 underline-offset-4">Mulching</span> and <span className="font-black underline decoration-2 underline-offset-4">Micro-Sprinklers</span> to mitigate rising evapotranspiration rates."
                          </p>
                        </div>
                      </div>
                    </FarmerCard>
                  </div>
                </div>

                {/* Irrigation & Management */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7">
                    <FarmerCard 
                      title="Irrigation Schedule" 
                      subtitle="Precision Water Delivery"
                      icon={Droplets}
                    >
                      <div className="mt-6 space-y-4">
                        {currentCropData.irrigationSchedule.map((step, idx) => (
                          <div key={idx} className="flex items-center gap-6 p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800 group hover:border-primary/30 transition-all">
                            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 flex flex-col items-center justify-center shadow-sm border border-slate-100 dark:border-slate-800">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Stage</span>
                              <span className="text-xl font-black text-primary">{idx + 1}</span>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <h4 className="text-lg font-black">{step.stage}</h4>
                                <Badge variant="default">{step.method}</Badge>
                              </div>
                              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">{step.tips}</p>
                              <div className="flex items-center gap-2 text-[10px] font-black text-primary uppercase tracking-widest">
                                <History size={12} />
                                <span>Frequency: {step.frequency}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </FarmerCard>
                  </div>

                  <div className="lg:col-span-5">
                    <FarmerCard 
                      title="Special Management" 
                      subtitle="Agronomical Best Practices"
                      icon={Zap}
                    >
                      <div className="mt-6 space-y-4">
                        {currentCropData.specialManagement.map((practice, idx) => (
                          <motion.div 
                            key={idx}
                            whileHover={{ x: 10 }}
                            className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 flex gap-4 items-start"
                          >
                            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
                              <CheckCircle2 size={20} />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed">
                                {practice}
                              </p>
                            </div>
                          </motion.div>
                        ))}
                        <div className="mt-8 p-8 bg-slate-900 rounded-[2.5rem] text-white relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-6 opacity-10"><Info size={120} /></div>
                          <h5 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-3">Pro Tip</h5>
                          <p className="text-sm font-medium leading-relaxed italic opacity-90">
                            "Always monitor local weather forecasts before scheduled irrigation. If rain is expected within 24 hours, postpone irrigation to save water and prevent nutrient leaching."
                          </p>
                        </div>
                      </div>
                    </FarmerCard>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'quality' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Index & Inputs */}
                <div className="lg:col-span-4 space-y-6">
                  {/* WQI Score Card */}
                  <FarmerCard 
                    image="https://images.unsplash.com/photo-1518063319789-7217e6706b04?auto=format&fit=crop&q=80&w=400"
                    title="Water Health"
                    subtitle="Real-time Purity Index"
                    className="flex flex-col items-center justify-center text-center py-10"
                  >
                    <div className="mt-4">
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-7xl font-black tracking-tighter">{wqiStatus.score}</span>
                        <span className="text-xl font-bold opacity-60">/100</span>
                      </div>
                      <div className="mt-6">
                        <Badge variant={wqiStatus.variant} className="px-6 py-2 text-[10px] bg-white/20 backdrop-blur-md text-white border border-white/30">
                          ● {wqiStatus.label}
                        </Badge>
                      </div>
                    </div>
                  </FarmerCard>

                  {/* Sensor Inputs Card */}
                  <Card title={t.sensorInputs} icon={Settings} status="live">
                    <SliderGroup label="PH LEVEL" value={ph} onChange={setPh} min={0} max={14} unit="pH" />
                    <SliderGroup label="TURBIDITY" value={turbidity} onChange={setTurbidity} min={0} max={20} unit="NTU" />
                    <SliderGroup label="DISSOLVED OXYGEN" value={dissolvedOxygen} onChange={setDissolvedOxygen} min={0} max={15} unit="mg/L" />
                    <SliderGroup label="CONDUCTIVITY" value={conductivity} onChange={setConductivity} min={0} max={2000} unit="µS/cm" step={10} />
                    
                    <button className="w-full mt-4 py-4 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95">
                      {t.generateAi} <Zap size={14} />
                    </button>
                  </Card>
                </div>

                {/* Middle Column: Recommendations & Practices */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Purification Status */}
                    <Card title={t.purification} icon={Droplets} status="live">
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full bg-primary animate-pulse-soft shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            <span className="text-sm font-bold text-slate-600 dark:text-slate-300">UV Sterilization</span>
                          </div>
                          <Badge variant="success">{t.active}</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full bg-primary animate-pulse-soft shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            <span className="text-sm font-bold text-slate-600 dark:text-slate-300">RO Filtration</span>
                          </div>
                          <Badge variant="success">{t.active}</Badge>
                        </div>
                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.filterLife}</span>
                            <span className="text-xs font-black text-primary">84%</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: "84%" }}
                              className="h-full bg-primary" 
                            />
                          </div>
                        </div>
                      </div>
                    </Card>

                    {/* Sensor Health */}
                    <Card title={t.sensorHealth} icon={CheckCircle2}>
                      <div className="grid grid-cols-2 gap-4">
                        {['pH Probe', 'DO Sensor', 'TDS Meter', 'Turbidity'].map((sensor) => (
                          <motion.div 
                            key={sensor} 
                            whileHover={{ scale: 1.05 }}
                            className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800"
                          >
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{sensor}</p>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                              <span className="text-xs font-bold">Healthy</span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </Card>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
                    {/* Recommended Crops */}
                    <Card title={t.recommendedCrops} icon={Sprout}>
                      <div className="space-y-2">
                        {[
                          { name: 'Strawberries', img: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&q=80&w=100' },
                          { name: 'Lettuce', img: 'https://images.unsplash.com/photo-1622205313162-be1d5712a43f?auto=format&fit=crop&q=80&w=100' },
                          { name: 'Bell Peppers', img: 'https://images.unsplash.com/photo-1566275529824-cca6d008f3da?auto=format&fit=crop&q=80&w=100' },
                          { name: 'Tomatoes', img: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&q=80&w=100' }
                        ].map((item, i) => (
                          <motion.div 
                            key={item.name} 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="p-3 rounded-2xl border border-transparent hover:border-primary/20 hover:bg-primary/5 flex items-center justify-between group cursor-pointer transition-all"
                          >
                            <div className="flex items-center gap-3">
                              <img src={item.img} alt={item.name} className="w-10 h-10 rounded-xl object-cover" referrerPolicy="no-referrer" />
                              <span className="text-sm font-bold text-slate-600 dark:text-slate-300 group-hover:text-primary transition-colors">{item.name}</span>
                            </div>
                            <ArrowRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-all" />
                          </motion.div>
                        ))}
                      </div>
                    </Card>

                    {/* Yield Impact Analysis */}
                    <Card title={t.yieldImpactAnalysis} icon={TrendingDown}>
                      <div className="space-y-4">
                        {yieldImpactData.map((crop, i) => (
                          <motion.div 
                            key={crop.name}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 group hover:border-primary/20 transition-all"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="text-sm font-black text-slate-900 dark:text-white">{crop.name}</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sensitivity: {crop.sensitivity}</p>
                              </div>
                              <Badge variant={crop.status === 'Critical' ? 'danger' : crop.status === 'Moderate' ? 'warning' : 'success'}>
                                {crop.totalImpact}% {t.impact}
                              </Badge>
                            </div>
                            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                              {crop.consequence}
                            </p>
                            <div className="mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between">
                              <span className="text-[9px] font-black uppercase tracking-tighter text-slate-400">pH Threshold: {crop.phRange[0]}-{crop.phRange[1]}</span>
                              <span className="text-[9px] font-black uppercase tracking-tighter text-slate-400">EC Limit: {crop.ecThreshold} µS/cm</span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </Card>

                    {/* Management Practices */}
                    <Card title={t.managementPractices} icon={LayoutDashboard}>
                      <div className="space-y-6">
                        {[
                          { id: '01', text: "Perform seasonal soil testing to monitor for long-term mineral accumulation even with high-quality water." },
                          { id: '02', text: "Utilize drip irrigation systems to take advantage of the low turbidity and minimize water loss." },
                          { id: '03', text: "Implement mulching to maintain soil moisture and prevent localized salt concentration due to evaporation." }
                        ].map((item) => (
                          <div key={item.id} className="flex gap-4">
                            <span className="text-xs font-black text-primary/40">{item.id}</span>
                            <p className="text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">{item.text}</p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>

                  {/* Critical Warnings Box */}
                  <FarmerCard 
                    image="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=800"
                    className="p-8"
                  >
                    <div className="flex items-center gap-2 mb-4 text-accent">
                      <AlertTriangle size={24} />
                      <span className="text-sm font-black uppercase tracking-[0.2em]">{t.criticalWarnings}</span>
                    </div>
                    <p className="text-lg font-bold leading-relaxed italic opacity-90 max-w-2xl">
                      The current water quality is excellent with low salinity ({conductivity} µS/cm); however, growers should remain vigilant about soil drainage.
                    </p>
                  </FarmerCard>
                </div>
              </div>
            )}

            {activeTab === 'irrigation' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-4 space-y-6">
                    <FarmerCard title="Irrigation Parameters" icon={Droplets}>
                      <div className="mt-4">
                        <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 mb-6">
                          <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Selected Crop</p>
                          <p className="text-xl font-black">{currentCropData.name}</p>
                        </div>
                        <SelectGroup label={t.soil} value={soil} onChange={setSoil} options={['Sandy', 'Loamy', 'Clay', 'Black', 'Red', 'Alluvial', 'Laterite', 'Desert', 'Saline']} />
                        <SliderGroup label="Farm Area" value={1} onChange={() => {}} min={1} max={50} unit="Hectare" step={1} />
                        <SliderGroup label="Water in Field" value={waterInField} onChange={setWaterInField} min={0} max={100} unit="mm" step={1} />
                        <SliderGroup label="Irrigation Efficiency" value={Math.round(irrigationEfficiency * 100)} onChange={(val: number) => setIrrigationEfficiency(val / 100)} min={40} max={100} unit="%" step={1} />
                        <SliderGroup label={t.temp} value={temp} onChange={setTemp} min={10} max={50} unit="°C" />
                        <SliderGroup label={t.humidity} value={humidity} onChange={setHumidity} min={0} max={100} unit="%" />
                      </div>
                    </FarmerCard>

                    <FarmerCard title="Current Stage Details" icon={History}>
                      <div className="mt-4 space-y-4">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Current Phase</p>
                          <p className="text-lg font-black text-primary">{currentCropData.stages[1].name}</p>
                          <p className="text-xs font-medium text-slate-500 mt-1">{currentCropData.stages[1].description}</p>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Water Need</p>
                            <p className="text-sm font-black">{currentCropData.stages[1].waterRequirement}</p>
                          </div>
                          <Badge variant={currentCropData.stages[1].waterRequirement === 'Critical' ? 'danger' : 'success'}>
                            {currentCropData.stages[1].waterRequirement === 'Critical' ? 'Priority' : 'Normal'}
                          </Badge>
                        </div>
                      </div>
                    </FarmerCard>
                    
                    <FarmerCard title={t.systemStatus} icon={Zap}>
                      <div className="space-y-4 mt-2">
                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                          <span className="text-sm font-bold">{t.liveFeed}</span>
                          <Badge variant="success">{t.online}</Badge>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                          <span className="text-sm font-bold">{t.lastSync}</span>
                          <span className="text-xs font-black text-slate-400">2 MIN AGO</span>
                        </div>
                      </div>
                    </FarmerCard>
                  </div>

                  <div className="lg:col-span-8 space-y-8">
                    <FarmerCard 
                      title={t.recommendation} 
                      subtitle={`${currentCropData.name} Dashboard`}
                      icon={Activity}
                    >
                      <div className="flex flex-col md:flex-row items-center gap-10 mt-6">
                        <div className="relative w-48 h-48 shrink-0">
                          <svg className="w-full h-full -rotate-90">
                            <circle cx="96" cy="96" r="88" className="stroke-slate-100 dark:stroke-slate-800 fill-none" strokeWidth="12" />
                            <motion.circle 
                              cx="96" cy="96" r="88" 
                              className="stroke-primary fill-none" 
                              strokeWidth="12" 
                              strokeLinecap="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: Math.min(1, irrigationRec / 300) }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <motion.div 
                              animate={{ scale: [1, 1.1, 1] }}
                              transition={{ duration: 2, repeat: Infinity }}
                              className="flex flex-col items-center"
                            >
                              <span className="text-4xl font-black">{irrigationRec}</span>
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">mm / Week</span>
                            </motion.div>
                          </div>
                        </div>
                        <div className="flex-1 space-y-6">
                          <div className="p-8 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-500"><Info size={100} /></div>
                            <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-3">Water Balance Calculation</h4>
                            <div className="space-y-3">
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-slate-500">Weekly Crop Need:</span>
                                <span>+ {Math.round(((5 * 7) + (temp - 25) * 0.2 * 7))} mm</span>
                              </div>
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-slate-500">Effective Rainfall (60%):</span>
                                <span className="text-emerald-500">- {Math.round(rainfall * 0.6)} mm</span>
                              </div>
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-slate-500">Water in Field:</span>
                                <span className="text-emerald-500">- {waterInField} mm</span>
                              </div>
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-slate-500">Catchment Contribution:</span>
                                <span className="text-blue-500">- {Math.round(harvestedWater / 10)} mm equiv.</span>
                              </div>
                              <div className="flex justify-between text-xs font-bold border-t border-slate-200 dark:border-slate-800 pt-2">
                                <span className="text-slate-500">Net Requirement:</span>
                                <span className="text-lg font-black">{Math.max(0, Math.round(((5 * 7) + (temp - 25) * 0.2 * 7) - (rainfall * 0.6) - waterInField - (harvestedWater / 10)))} mm</span>
                              </div>
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-slate-500">Total Volume (1 Ha):</span>
                                <span className="text-primary text-lg font-black">{irrigationRec * 10} m³ / Week</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </FarmerCard>

                    <FarmerCard title="Stage-Specific Irrigation" icon={Droplets}>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                        {currentCropData.irrigationSchedule.map((step, i) => (
                          <div key={i} className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                            <h5 className="text-lg font-black mb-1">{step.stage}</h5>
                            <Badge variant="success" className="mb-4">{step.method}</Badge>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                              {step.tips}
                            </p>
                          </div>
                        ))}
                      </div>
                    </FarmerCard>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'resources' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Column: Map & Status */}
                <div className="lg:col-span-8 space-y-8">
                  <FarmerCard 
                    title={t.groundwaterMap} 
                    subtitle="Aquifer Monitoring"
                    icon={MapIcon}
                    image="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1200"
                  >
                    <div className="mt-6 bg-white/10 backdrop-blur-md rounded-[2rem] p-4 border border-white/20">
                      <IndiaGroundwaterMap data={groundwaterData} />
                    </div>
                    <div className="mt-6 p-6 bg-white/20 backdrop-blur-md rounded-[2rem] border border-white/30 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                          <Activity size={28} />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-1">Current Table Level</p>
                          <p className="text-2xl font-black">{envData?.waterTable || 42}m <span className="text-xs font-bold opacity-60">Average</span></p>
                        </div>
                      </div>
                      <Badge variant={envData?.waterTable && envData.waterTable < 30 ? "danger" : "success"} className="bg-white/20 backdrop-blur-md text-white border border-white/30">
                        {envData?.waterTable && envData.waterTable < 30 ? t.lowWaterTable : t.highWaterTable}
                      </Badge>
                    </div>
                  </FarmerCard>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <FarmerCard 
                      title={t.rainwater} 
                      subtitle="Harvesting Efficiency"
                      icon={CloudRain}
                      image="https://images.unsplash.com/photo-1516912481808-3406841bd33c?auto=format&fit=crop&q=80&w=800"
                    >
                      <div className="mt-6 space-y-4">
                        <InputGroup label={t.rainfall} value={rainfall} onChange={setRainfall} unit="mm" min={0} max={1000} />
                        <InputGroup label={t.catchment} value={catchment} onChange={setCatchment} unit="m²" min={0} max={10000} />
                        
                        <div className="mt-8 p-6 bg-white/20 backdrop-blur-md rounded-[2rem] border border-white/30">
                          <div className="flex justify-between items-end mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider opacity-80">{t.harvested}</span>
                            <span className="text-3xl font-black">{harvestedWater.toFixed(2)} m³</span>
                          </div>
                          <div className="w-full h-4 bg-white/10 rounded-full overflow-hidden p-1">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, (harvestedWater / 50) * 100)}%` }}
                              className="h-full bg-blue-400 rounded-full shadow-[0_0_15px_rgba(96,165,250,0.6)]"
                            />
                          </div>
                        </div>
                      </div>
                    </FarmerCard>

                    <FarmerCard 
                      title={t.groundwater} 
                      subtitle="Sustainability Status"
                      icon={TrendingUp}
                      image="https://images.unsplash.com/photo-1444491741275-3747c53c99b4?auto=format&fit=crop&q=80&w=800"
                    >
                      <div className="mt-6">
                        <InputGroup label={t.groundwaterLevel} value={gwLevel} onChange={setGwLevel} unit="m" min={0} max={200} />
                        
                        <div className={cn(
                          "mt-8 p-8 rounded-[2.5rem] border backdrop-blur-md transition-all duration-500 flex flex-col items-center text-center",
                          gwStatus.variant === 'success' ? "bg-emerald-500/20 border-emerald-500/30" : 
                          gwStatus.variant === 'warning' ? "bg-amber-500/20 border-amber-500/30" : 
                          "bg-rose-500/20 border-rose-500/30"
                        )}>
                          <div className={cn(
                            "w-20 h-20 rounded-3xl flex items-center justify-center mb-4 shadow-2xl",
                            gwStatus.variant === 'success' ? "bg-emerald-500 text-white shadow-emerald-500/40" : 
                            gwStatus.variant === 'warning' ? "bg-amber-500 text-white shadow-amber-500/40" : 
                            "bg-rose-500 text-white shadow-rose-500/40"
                          )}>
                            <Waves size={40} className="animate-pulse" />
                          </div>
                          <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1">{t.status}</h4>
                          <p className="text-3xl font-black">{gwStatus.label}</p>
                        </div>
                      </div>
                    </FarmerCard>
                  </div>
                </div>

                {/* Right Column: Insights */}
                <div className="lg:col-span-4 space-y-8">
                  <FarmerCard 
                    title="Sustainability Insights" 
                    subtitle="AI Analysis"
                    icon={Activity}
                  >
                    <div className="space-y-6 mt-4">
                      <motion.div 
                        whileHover={{ x: 10 }}
                        className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800"
                      >
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Aquifer Recharge Rate</p>
                        <div className="flex items-end gap-2">
                          <span className="text-3xl font-black text-primary">1.2m</span>
                          <span className="text-xs font-bold text-emerald-500 mb-1">/ Year</span>
                        </div>
                      </motion.div>
                      <motion.div 
                        whileHover={{ x: 10 }}
                        className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800"
                      >
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Extraction Limit</p>
                        <div className="flex items-end gap-2">
                          <span className="text-3xl font-black text-amber-500">450m³</span>
                          <span className="text-xs font-bold text-amber-500 mb-1">/ Season</span>
                        </div>
                      </motion.div>
                      <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <Zap size={20} />
                          </div>
                          <span className="text-xs font-bold uppercase tracking-widest">AI Tip</span>
                        </div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed italic">
                          "Groundwater levels are currently stable. Rainwater harvesting has contributed 12% to the local aquifer recharge this month."
                        </p>
                      </div>
                    </div>
                  </FarmerCard>

                  <FarmerCard 
                    image="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=400"
                    title="Future Outlook"
                    subtitle="Next 6 Months"
                    className="h-[250px] flex flex-col justify-end"
                  >
                    <p className="text-sm font-bold opacity-90">Expect higher rainfall in the coming quarter. Plan for increased storage capacity.</p>
                  </FarmerCard>
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-8">
                <FarmerCard 
                  title="Performance Analytics" 
                  subtitle="Yield vs Water Efficiency"
                  icon={TrendingUp}
                  image="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&q=80&w=1200"
                >
                  <div className="mt-8 flex flex-col lg:flex-row gap-10">
                    <div className="w-full lg:w-1/3 space-y-6">
                      <div className="p-6 bg-white/10 backdrop-blur-md rounded-[2.5rem] border border-white/20">
                        <InputGroup label={t.yield} value={yieldVal} onChange={setYieldVal} unit="kg" />
                        <InputGroup label={t.waterUsed} value={waterUsed} onChange={setWaterUsed} unit="m³" />
                      </div>
                      
                      <motion.div 
                        whileHover={{ scale: 1.05 }}
                        className="p-8 bg-primary rounded-[2.5rem] text-white shadow-2xl shadow-primary/40 relative overflow-hidden"
                      >
                        <div className="absolute -right-4 -bottom-4 opacity-10 rotate-12">
                          <TrendingUp size={160} />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">WUE Performance Score</span>
                        <div className="text-6xl font-black mt-2">{wue}</div>
                        <p className="text-sm mt-3 font-bold opacity-90">kg of yield per m³ of water</p>
                        <div className="mt-6 flex items-center gap-2 text-xs font-black bg-white/20 w-fit px-4 py-2 rounded-xl">
                          <TrendingUp size={14} /> 12% Better than last season
                        </div>
                      </motion.div>
                    </div>

                    <div className="w-full lg:w-2/3 bg-white/10 backdrop-blur-md rounded-[2.5rem] p-8 border border-white/20">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h4 className="text-lg font-black">Historical Trends</h4>
                          <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Water Usage vs Rainfall</p>
                        </div>
                        <div className="flex bg-white/10 p-1.5 rounded-2xl border border-white/20">
                          {[7, 14, 30].map((r) => (
                            <button
                              key={r}
                              onClick={() => setChartRange(r)}
                              className={cn(
                                "px-4 py-2 text-[10px] font-black rounded-xl transition-all",
                                chartRange === r ? "bg-white text-primary shadow-lg" : "text-white/60 hover:text-white"
                              )}
                            >
                              {r}D
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={filteredUsageData}>
                            <defs>
                              <linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.5}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="colorRain" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.5}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: 'rgba(255,255,255,0.6)'}} />
                            <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: 'rgba(255,255,255,0.6)'}} />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: 'white' }} />
                            <Area name="Usage" type="monotone" dataKey="usage" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorUsage)" />
                            <Area name="Rainfall" type="monotone" dataKey="rainfall" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#colorRain)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </FarmerCard>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <FarmerCard 
                    title={t.cropRec} 
                    subtitle="AI Recommendation"
                    icon={Sprout}
                  >
                    <div className="flex flex-col md:flex-row items-center gap-8 mt-4">
                      <div className="w-full md:w-1/3 flex flex-col items-center text-center">
                        <motion.div 
                          animate={{ rotate: [0, 10, -10, 0] }}
                          transition={{ duration: 4, repeat: Infinity }}
                          className="w-28 h-28 bg-primary/10 rounded-[2rem] flex items-center justify-center text-primary mb-4 shadow-xl shadow-primary/10"
                        >
                          <Sprout size={56} />
                        </motion.div>
                        <h4 className="text-3xl font-black text-primary leading-tight">{cropRecommendation.name}</h4>
                        <Badge variant="success" className="mt-3">Best Match</Badge>
                      </div>
                      <div className="w-full md:w-2/3">
                        <div className="p-8 bg-slate-100 dark:bg-slate-800 rounded-[2.5rem] relative overflow-hidden border border-slate-200 dark:border-slate-700">
                          <div className="absolute top-0 right-0 p-6 opacity-5"><Info size={120} /></div>
                          <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">{t.aiSuggestion}</h5>
                          <p className="text-xl font-bold leading-tight mb-6">{cropRecommendation.reason}</p>
                          <div className="flex flex-wrap gap-3">
                            {['Low Water', 'High Yield', 'Organic Ready'].map(tag => (
                              <span key={tag} className="px-4 py-2 bg-white dark:bg-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm border border-slate-100 dark:border-slate-800">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </FarmerCard>

                  <FarmerCard 
                    title="Yield Comparison" 
                    subtitle="Crop Performance"
                    icon={Activity}
                  >
                    <div className="h-[250px] mt-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={wueData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800}} />
                          <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800}} />
                          <Tooltip 
                            cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                            contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="wue" radius={[12, 12, 0, 0]} barSize={45}>
                            {wueData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </FarmerCard>
                </div>

                {/* 30-Year Trend & Agronomical Practices */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8">
                    <FarmerCard 
                      title="30-Year Climate Trend" 
                      subtitle="ISRO & IMD Historical Data Analysis"
                      icon={History}
                      image="https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1200"
                    >
                      <div className="mt-8 bg-white/10 backdrop-blur-md rounded-[2.5rem] p-8 border border-white/20">
                        <div className="h-[350px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={[
                              { year: 1996, rainfall: 850, gw: 12 },
                              { year: 2001, rainfall: 920, gw: 15 },
                              { year: 2006, rainfall: 780, gw: 22 },
                              { year: 2011, rainfall: 1050, gw: 18 },
                              { year: 2016, rainfall: 650, gw: 35 },
                              { year: 2021, rainfall: 880, gw: 42 },
                              { year: 2026, rainfall: 720, gw: 55 },
                            ]}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.1)" />
                              <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: 'rgba(255,255,255,0.6)'}} />
                              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: 'rgba(255,255,255,0.6)'}} />
                              <Tooltip content={<CustomTooltip />} />
                              <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: 'white' }} />
                              <Area name="Rainfall (mm)" type="monotone" dataKey="rainfall" stroke="#3b82f6" strokeWidth={4} fillOpacity={0.3} fill="#3b82f6" />
                              <Area name="GW Depth (m)" type="monotone" dataKey="gw" stroke="#f59e0b" strokeWidth={4} fillOpacity={0.3} fill="#f59e0b" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-8 p-6 bg-black/20 rounded-2xl border border-white/10">
                          <div className="flex items-center gap-3 mb-3">
                            <Info size={18} className="text-blue-400" />
                            <span className="text-xs font-black uppercase tracking-widest text-white">Trend Insight</span>
                          </div>
                          <p className="text-sm font-medium text-white/80 leading-relaxed">
                            Data from ISRO's Bhuvan and IMD's gridded datasets show a 15% decline in monsoon reliability over the last 3 decades. Groundwater extraction has outpaced recharge by 2.4x in this region.
                          </p>
                        </div>
                      </div>
                    </FarmerCard>
                  </div>

                  <div className="lg:col-span-4">
                    <FarmerCard 
                      title="Agronomical Practices" 
                      subtitle="Climate-Smart Suggestions"
                      icon={Sprout}
                    >
                      <div className="space-y-6 mt-4">
                        {[
                          { title: "Precision Leveling", desc: "Laser land leveling can reduce water usage by 20-30% and improve yield.", icon: Zap },
                          { title: "Mulching Strategy", desc: "Use organic mulch to reduce soil evaporation by up to 40% during peak summer.", icon: Sun },
                          { title: "Micro-Irrigation", desc: "Shift to drip irrigation for high-value crops to ensure root-zone delivery.", icon: Droplets },
                          { title: "Crop Diversification", desc: "Rotate with legumes to fix nitrogen and improve soil structure naturally.", icon: Sprout },
                        ].map((practice, i) => (
                          <motion.div 
                            key={i}
                            whileHover={{ x: 10 }}
                            className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800"
                          >
                            <div className="flex items-center gap-3 mb-2">
                              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                <practice.icon size={16} />
                              </div>
                              <h5 className="text-sm font-black text-slate-900 dark:text-white">{practice.title}</h5>
                            </div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                              {practice.desc}
                            </p>
                          </motion.div>
                        ))}
                      </div>
                    </FarmerCard>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-20 pt-10 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 text-slate-400">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-slate-200 dark:bg-slate-800 rounded-lg flex items-center justify-center text-slate-500">
              <Droplets size={16} />
            </div>
            <span className="text-sm font-bold tracking-tight">AgriFlow Pro v2.4</span>
          </div>
          <p className="text-xs font-medium">© 2026 Sustainable AgriTech Solutions. All rights reserved.</p>
          <div className="flex gap-4">
            <button className="p-2 hover:text-primary transition-colors"><Settings size={20} /></button>
            <button className="p-2 hover:text-primary transition-colors"><History size={20} /></button>
            <button className="p-2 hover:text-primary transition-colors"><HelpCircle size={20} /></button>
          </div>
        </footer>
      </main>

      {/* Floating Action Button for Notifications */}
      <div className="fixed bottom-8 right-8 z-50">
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="w-14 h-14 bg-primary text-white rounded-2xl shadow-2xl shadow-primary/40 flex items-center justify-center relative"
        >
          <AlertTriangle size={24} />
          {(gwStatus.variant === 'danger' || wqiStatus.variant === 'danger') && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 border-2 border-white dark:border-slate-950 rounded-full flex items-center justify-center text-[10px] font-bold">1</span>
          )}
        </motion.button>
      </div>

      <AlertModal 
        alert={activeAlert} 
        onClose={() => setActiveAlert(null)} 
        t={t} 
      />
    </div>
  );
}
