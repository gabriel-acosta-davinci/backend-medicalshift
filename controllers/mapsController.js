/**
 * Controlador para generar URLs de Google Maps
 */

/**
 * Generar URL de embed de Google Maps para una búsqueda
 * GET /maps/embed?q=query&center=lat,lng
 */
exports.getEmbedUrl = async (req, res) => {
    try {
        const { q, center, zoom } = req.query;
        const apiKey = process.env.GOOGLE_MAPS_API_KEY;

        console.log('📥 GET /maps/embed - Parámetros:', { q, center, zoom, hasApiKey: !!apiKey });

        if (!apiKey) {
            console.error('❌ Google Maps API Key no configurada');
            return res.status(500).json({
                error: 'Google Maps API Key no configurada',
                message: 'Configura GOOGLE_MAPS_API_KEY en las variables de entorno'
            });
        }

        if (!q && !center) {
            console.error('❌ Parámetros insuficientes');
            return res.status(400).json({
                error: 'Se requiere al menos un parámetro: q (búsqueda) o center (lat,lng)'
            });
        }

        // Construir URL de embed
        let embedUrl;
        if (center) {
            // Usar coordenadas específicas
            const [lat, lng] = center.split(',');
            const zoomLevel = zoom || '15';
            embedUrl = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${lat},${lng}&zoom=${zoomLevel}`;
        } else {
            // Usar búsqueda por texto
            embedUrl = `https://www.google.com/maps/embed/v1/search?key=${apiKey}&q=${encodeURIComponent(q)}`;
        }

        console.log('✅ URL de embed generada:', embedUrl.substring(0, 80) + '...');

        res.json({
            url: embedUrl,
            query: q || center
        });
    } catch (error) {
        console.error('❌ Error generando URL de mapa:', error);
        res.status(500).json({
            error: 'Error al generar URL de mapa',
            message: error.message
        });
    }
};

/**
 * Generar URL de embed para una dirección específica
 * GET /maps/embed/place?address=address
 */
exports.getPlaceEmbedUrl = async (req, res) => {
    try {
        const { address } = req.query;
        const apiKey = process.env.GOOGLE_MAPS_API_KEY;

        console.log('📥 GET /maps/embed/place - Dirección:', address, 'hasApiKey:', !!apiKey);

        if (!apiKey) {
            console.error('❌ Google Maps API Key no configurada');
            return res.status(500).json({
                error: 'Google Maps API Key no configurada',
                message: 'Configura GOOGLE_MAPS_API_KEY en las variables de entorno'
            });
        }

        if (!address) {
            console.error('❌ Parámetro address requerido');
            return res.status(400).json({
                error: 'Se requiere el parámetro address'
            });
        }

        // Construir URL de embed para un lugar específico
        const embedUrl = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}`;

        console.log('✅ URL de embed generada para dirección:', embedUrl.substring(0, 80) + '...');

        res.json({
            url: embedUrl,
            address
        });
    } catch (error) {
        console.error('❌ Error generando URL de mapa para lugar:', error);
        res.status(500).json({
            error: 'Error al generar URL de mapa',
            message: error.message
        });
    }
};

