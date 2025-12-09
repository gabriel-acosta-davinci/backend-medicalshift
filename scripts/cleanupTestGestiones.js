require('dotenv').config();
const { db } = require('../config/firebase');

/**
 * Script para limpiar gestiones de prueba
 * Elimina gestiones que coincidan con ciertos criterios (nombres de prueba, fechas antiguas, etc.)
 */

async function cleanupTestGestiones() {
    try {
        const userId = process.env.CLEANUP_USER_ID || '40987654'; // Cambiar según necesites
        
        console.log(`Limpiando gestiones de prueba para userId: ${userId}`);
        
        // Obtener todas las gestiones del usuario
        const snapshot = await db.collection('gestiones')
            .where('userId', '==', userId)
            .get();
        
        console.log(`Total de gestiones encontradas: ${snapshot.size}`);
        
        // Criterios para identificar gestiones de prueba
        const testNames = [
            'Oncología', // Si hay muchas duplicadas
            'Gestión de ejemplo',
            // Agregar más nombres de prueba si es necesario
        ];
        
        // Opción 1: Eliminar gestiones con nombres específicos (si hay muchas duplicadas)
        // Descomentar si quieres usar esta opción
        /*
        let deletedCount = 0;
        for (const doc of snapshot.docs) {
            const data = doc.data();
            const nombre = data.nombre || '';
            
            // Contar cuántas gestiones hay con este nombre
            const countSnapshot = await db.collection('gestiones')
                .where('userId', '==', userId)
                .where('nombre', '==', nombre)
                .get();
            
            // Si hay más de 3 gestiones con el mismo nombre, eliminar las más antiguas
            if (countSnapshot.size > 3 && testNames.includes(nombre)) {
                // Ordenar por createdAt y eliminar las más antiguas
                const sortedDocs = countSnapshot.docs.sort((a, b) => {
                    const aTime = a.data().createdAt?.toMillis() || 0;
                    const bTime = b.data().createdAt?.toMillis() || 0;
                    return aTime - bTime;
                });
                
                // Eliminar todas excepto las 3 más recientes
                for (let i = 0; i < sortedDocs.length - 3; i++) {
                    await sortedDocs[i].ref.delete();
                    deletedCount++;
                    console.log(`Eliminada gestión: ${sortedDocs[i].id} - ${nombre}`);
                }
            }
        }
        */
        
        // Opción 2: Eliminar gestiones duplicadas de "Oncología"
        // Mantener solo las 3 gestiones de "Oncología" más recientes
        const oncologiaGestiones = [];
        const otrasGestiones = [];
        
        snapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.nombre === 'Oncología') {
                oncologiaGestiones.push({ doc, data });
            } else {
                otrasGestiones.push({ doc, data });
            }
        });
        
        // Ordenar gestiones de Oncología por fecha de creación (más recientes primero)
        oncologiaGestiones.sort((a, b) => {
            const aTime = a.data.createdAt?.toMillis() || 0;
            const bTime = b.data.createdAt?.toMillis() || 0;
            return bTime - aTime; // Más recientes primero
        });
        
        let deletedCount = 0;
        
        // Mantener solo las 3 gestiones de Oncología más recientes
        if (oncologiaGestiones.length > 3) {
            const toDelete = oncologiaGestiones.slice(3); // Todas excepto las 3 primeras
            for (const { doc } of toDelete) {
                await doc.ref.delete();
                deletedCount++;
                console.log(`Eliminada gestión duplicada de Oncología: ${doc.id}`);
            }
        }
        
        console.log(`\nGestiones de Oncología: ${oncologiaGestiones.length} encontradas, ${Math.min(3, oncologiaGestiones.length)} mantenidas`);
        console.log(`Otras gestiones: ${otrasGestiones.length} (todas mantenidas)`);
        
        console.log(`\n✅ Limpieza completada. Gestiones eliminadas: ${deletedCount}`);
        console.log(`Gestiones restantes: ${snapshot.size - deletedCount}`);
        
    } catch (error) {
        console.error('Error limpiando gestiones:', error);
        process.exit(1);
    }
}

// Ejecutar el script
cleanupTestGestiones()
    .then(() => {
        console.log('Script finalizado');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Error:', error);
        process.exit(1);
    });

