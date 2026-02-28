// ========== STATISTIQUES DYNAMIQUES ==========
// Mêmes données que dans carte.js pour la cohérence
var communes = [
    { nom: 'Cocody', statut: 'rouge', cas: 245 },
    { nom: 'Plateau', statut: 'orange', cas: 89 },
    { nom: 'Treichville', statut: 'vert', cas: 12 },
    { nom: 'Yopougon', statut: 'rouge', cas: 312 },
    { nom: 'Abobo', statut: 'rouge', cas: 278 },
    { nom: 'Adjamé', statut: 'orange', cas: 67 },
    { nom: 'Koumassi', statut: 'vert', cas: 0 },
    { nom: 'Port-Bouët', statut: 'orange', cas: 45 },
    { nom: 'Marcory', statut: 'vert', cas: 0},
    { nom: 'Bingerville', statut: 'vert', cas: 0 },
    { nom: 'Anyama', statut: 'orange', cas: 56 },
    { nom: 'Songon', statut: 'vert', cas: 0 },
    { nom: 'Attécoubé', statut: 'rouge', cas: 156 }
];

// Mettre à jour les statistiques
function mettreAJourStats() {
    var rouges = document.getElementById('zones-rouges');
    var oranges = document.getElementById('zones-oranges');
    var vertes = document.getElementById('zones-vertes');
    
    if (rouges) {
        rouges.textContent = communes.filter(c => c.statut === 'rouge').length;
    }
    if (oranges) {
        oranges.textContent = communes.filter(c => c.statut === 'orange').length;
    }
    if (vertes) {
        vertes.textContent = communes.filter(c => c.statut === 'vert').length;
    }
}

// Appeler au chargement
document.addEventListener('DOMContentLoaded', mettreAJourStats);

// ========== CHARGER DONNÉES BACKEND (optionnel) ==========
async function chargerDonneesBackend() {
    try {
        const response = await fetch('https://ton-backend.com/api/statistiques');
        const data = await response.json();
        
        if (data && data.communes) {
            communes = data.communes;
            mettreAJourStats();
        }
    } catch (error) {
        console.log('Backend non disponible, utilisation données locales');
    }
}

 Décommenter_pour_activer l'API
 chargerDonneesBackend();