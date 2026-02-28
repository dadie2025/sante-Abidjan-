// ========== INITIALISATION CARTE ==========
var map = L.map('map').setView([5.3600, -4.0083], 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
}).addTo(map);

// ========== VARIABLES GLOBALES ==========
let watchId = null;
let userPosition = null;
let zonesInfectees = [];
let notificationEnvoyee = {};
let surveillanceActive = false;

// Seuils de distance (en mètres)
const SEUIL_ALERTE = 2000;
const SEUIL_DANGER = 1000;
const SEUIL_CRITIQUE = 500;

// ========== DONNÉES DES COMMUNES ==========
var communes = [
    { nom: 'Cocody', lat: 5.3600, lng: -3.9900, statut: 'rouge', cas: 245 },
    { nom: 'Plateau', lat: 5.3300, lng: -4.0100, statut: 'orange', cas: 89 },
    { nom: 'Treichville', lat: 5.3100, lng: -4.0100, statut: 'vert', cas: 0 },
    { nom: 'Yopougon', lat: 5.3500, lng: -4.0800, statut: 'rouge', cas: 312 },
    { nom: 'Abobo', lat: 5.4200, lng: -4.0200, statut: 'rouge', cas: 278 },
    { nom: 'Adjamé', lat: 5.3400, lng: -4.0300, statut: 'orange', cas: 67 },
    { nom: 'Koumassi', lat: 5.2900, lng: -3.9600, statut: 'vert', cas: 0},
    { nom: 'Port-Bouët', lat: 5.2600, lng: -3.9400, statut: 'orange', cas: 45 },
    { nom: 'Marcory', lat: 5.3100, lng: -3.9800, statut: 'vert', cas: 0},
    { nom: 'Bingerville', lat: 5.3500, lng: -3.9000, statut: 'vert', cas: 0},
    { nom: 'Anyama', lat: 5.4800, lng: -4.0500, statut: 'orange', cas: 56 },
    { nom: 'Songon', lat: 5.3200, lng: -4.2300, statut: 'vert', cas: 0 },
    { nom: 'Attécoubé', lat: 5.3300, lng: -4.0500, statut: 'rouge', cas: 156 }
];

// ========== FONCTIONS PRINCIPALES ==========

// Obtenir la couleur selon le statut
function getCouleur(statut) {
    switch(statut) {
        case 'rouge': return '#e74c3c';
        case 'orange': return '#f39c12';
        case 'vert': return '#27ae60';
        default: return '#3498db';
    }
}

// Afficher les communes sur la carte
function afficherCommunes() {
    communes.forEach(function(commune) {
        var cercle = L.circle([commune.lat, commune.lng], {
            color: getCouleur(commune.statut),
            fillColor: getCouleur(commune.statut),
            fillOpacity: 0.7,
            radius: 1500
        }).addTo(map);
        
        cercle.bindPopup(`
            <b>${commune.nom}</b><br>
            <span style="color: ${getCouleur(commune.statut)};">●</span> 
            Statut: <b>${commune.statut.toUpperCase()}</b><br>
            Cas confirmés: <b>${commune.cas}</b><br>
            <small>Dernière mise à jour: ${new Date().toLocaleDateString()}</small>
        `);
    });
}

// Mettre à jour les statistiques
function mettreAJourStatistiques() {
    var rouges = communes.filter(c => c.statut === 'rouge').length;
    var oranges = communes.filter(c => c.statut === 'orange').length;
    var vertes = communes.filter(c => c.statut === 'vert').length;
    
    var zonesRouges = document.getElementById('zones-rouges');
    var zonesOranges = document.getElementById('zones-oranges');
    var zonesVertes = document.getElementById('zones-vertes');
    
    if (zonesRouges) zonesRouges.textContent = rouges;
    if (zonesOranges) zonesOranges.textContent = oranges;
    if (zonesVertes) zonesVertes.textContent = vertes;
}

// ========== FONCTIONS D'ALERTE ==========

// Identifier les zones infectées
function identifierZonesInfectees() {
    zonesInfectees = communes
        .filter(commune => commune.statut === 'rouge')
        .map(commune => ({
            nom: commune.nom,
            lat: commune.lat,
            lng: commune.lng,
            cas: commune.cas,
            rayon: SEUIL_ALERTE
        }));
    
    console.log(`🚨 ${zonesInfectees.length} zones infectées`);
}

// Démarrer la surveillance
function demarrerSurveillance() {
    if (!navigator.geolocation) {
        alert("❌ Votre navigateur ne supporte pas la géolocalisation");
        return false;
    }
    
    const options = {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10000
    };
    
    watchId = navigator.geolocation.watchPosition(
        positionMiseAJour,
        erreurPosition,
        options
    );
    
    surveillanceActive = true;
    console.log("📍 Surveillance GPS activée");
    
    const btn = document.getElementById('surveillance-btn');
    const status = document.getElementById('status-text');
    
    if (btn) {
        btn.innerHTML = '🛑 Désactiver';
        btn.style.background = '#e74c3c';
    }
    if (status) status.textContent = 'Activée';
    
    return true;
}

// Arrêter la surveillance
function arreterSurveillance() {
    if (watchId) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
        surveillanceActive = false;
        
        console.log("⏸️ Surveillance GPS arrêtée");
        
        const btn = document.getElementById('surveillance-btn');
        const status = document.getElementById('status-text');
        
        if (btn) {
            btn.innerHTML = '📍 Activer';
            btn.style.background = '#3498db';
        }
        if (status) status.textContent = 'Désactivée';
    }
}

// Activer/Désactiver (appelée par le bouton)
function toggleSurveillance() {
    console.log("🔄 Bouton cliqué - État actuel:", surveillanceActive);
    if (surveillanceActive) {
        arreterSurveillance();
    } else {
        demarrerSurveillance();
    }
}

// Mise à jour de la position
function positionMiseAJour(position) {
    userPosition = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
    };
    
    console.log("📍 Position:", userPosition.lat, userPosition.lng);
    verifierProximiteZones();
}

// Gestion des erreurs
function erreurPosition(error) {
    let message = "";
    switch(error.code) {
        case error.PERMISSION_DENIED:
            message = "❌ Vous avez refusé la géolocalisation";
            break;
        case error.POSITION_UNAVAILABLE:
            message = "❌ Position non disponible";
            break;
        case error.TIMEOUT:
            message = "❌ Délai d'attente dépassé";
            break;
    }
    
    console.log(message);
    alert(message);
    arreterSurveillance();
}

// Calcul de distance
function calculerDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2 - lat1) * Math.PI/180;
    const Δλ = (lon2 - lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
}

// Vérifier la proximité
function verifierProximiteZones() {
    if (!userPosition || zonesInfectees.length === 0) return;
    
    zonesInfectees.forEach(zone => {
        const distance = calculerDistance(
            userPosition.lat,
            userPosition.lng,
            zone.lat,
            zone.lng
        );
        
        if (distance <= SEUIL_ALERTE) {
            const cle = `${zone.nom}_${Math.floor(distance / 100)}`;
            const maintenant = Date.now();
            
            if (!notificationEnvoyee[cle] || 
                maintenant - notificationEnvoyee[cle] > 300000) {
                
                let niveau = "⚠️ ALERTE";
                let couleur = "#f39c12";
                
                if (distance <= SEUIL_CRITIQUE) {
                    niveau = "🚨 DANGER CRITIQUE";
                    couleur = "#e74c3c";
                } else if (distance <= SEUIL_DANGER) {
                    niveau = "🔴 DANGER";
                    couleur = "#e67e22";
                }
                
                envoyerNotification(zone, distance, niveau, couleur);
                notificationEnvoyee[cle] = maintenant;
            }
        }
    });
}

// Envoyer notification
function envoyerNotification(zone, distance, niveau, couleur) {
    const distanceKm = (distance / 1000).toFixed(1);
    
    console.log(`🚨 ALERTE: ${zone.nom} à ${distanceKm}km`);
    
    // Notification navigateur
    if (Notification.permission === 'granted') {
        new Notification(`🚨 ${zone.nom} - ${niveau}`, {
            body: `Vous êtes à ${distanceKm}km d'une zone infectée. Cas: ${zone.cas}`,
            requireInteraction: true
        });
    }
    
    // Bannière d'alerte
    afficherBanniereAlerte(zone, distanceKm, niveau, couleur);
}

// Bannière d'alerte
function afficherBanniereAlerte(zone, distanceKm, niveau, couleur) {
    const ancienne = document.getElementById('alerte-banniere');
    if (ancienne) ancienne.remove();
    
    const banniere = document.createElement('div');
    banniere.id = 'alerte-banniere';
    banniere.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${couleur};
        color: white;
        padding: 20px 30px;
        border-radius: 15px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        z-index: 2000;
        text-align: center;
        border: 3px solid white;
        animation: slideDown 0.5s ease;
    `;
    
    banniere.innerHTML = `
        <div style="font-size: 40px;">⚠️</div>
        <div style="font-size: 24px;">${niveau}</div>
        <div style="font-size: 20px;">${zone.nom}</div>
        <div>Distance: ${distanceKm} km</div>
        <div>Cas: ${zone.cas}</div>
        <button onclick="this.parentElement.remove()" 
                style="background: white; color: ${couleur}; border: none; 
                       padding: 10px 20px; margin-top: 10px; border-radius: 20px;
                       cursor: pointer; font-weight: bold;">
            OK
        </button>
    `;
    
    document.body.appendChild(banniere);
    
    // Animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideDown {
            from { top: -200px; opacity: 0; }
            to { top: 20px; opacity: 1; }
        }
    `;
    document.head.appendChild(style);
}

// ID utilisateur
function getUserId() {
    let userId = localStorage.getItem('userId');
    if (!userId) {
        userId = 'user_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('userId', userId);
    }
    return userId;
}

// Demander permission notifications
function demanderPermissionNotifications() {
    if (!("Notification" in window)) return;
    
    if (Notification.permission === 'granted') {
        console.log("✅ Notifications autorisées");
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

// Simulation pour test
function simulerAlerte(nomCommune) {
    const commune = communes.find(c => c.nom === nomCommune);
    if (!commune) {
        alert("Commune non trouvée");
        return;
    }
    
    userPosition = {
        lat: commune.lat + 0.005,
        lng: commune.lng + 0.005,
        accuracy: 10
    };
    
    console.log("🎯 Simulation:", nomCommune);
    verifierProximiteZones();
}

// ========== CHATBOX AMÉLIORÉ ==========
document.addEventListener('DOMContentLoaded', function() {
    // Éléments du DOM
    const chatButton = document.getElementById('chat-button');
    const chatContainer = document.getElementById('chat-container');
    const closeChat = document.getElementById('close-chat');
    const minimizeChat = document.getElementById('minimize-chat');
    const chatInput = document.getElementById('chat-input');
    const chatSend = document.getElementById('chat-send');
    const chatMessages = document.getElementById('chat-messages');
    const chatBadge = document.getElementById('chat-badge');
    const quickOptions = document.querySelectorAll('.quick-option');

    let isMinimized = false;
    let messageCount = 0;
    let contexte = {}; // Pour garder le contexte de la conversation

    // ===== 1. FONCTIONS UTILITAIRES =====
    function getCurrentTime() {
        const now = new Date();
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    // ===== 2. AJOUTER UN MESSAGE =====
    function addMessage(text, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = isUser ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
        
        const content = document.createElement('div');
        content.className = 'message-content';
        
        const textDiv = document.createElement('div');
        textDiv.className = 'message-text';
        textDiv.textContent = text;
        
        const timeDiv = document.createElement('div');
        timeDiv.className = 'message-time';
        timeDiv.textContent = getCurrentTime();
        
        content.appendChild(textDiv);
        content.appendChild(timeDiv);
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // ===== 3. AFFICHER INDICATEUR DE FRAPPE =====
    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message';
        typingDiv.id = 'typing-indicator';
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = '<i class="fas fa-robot"></i>';
        
        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.innerHTML = '<span></span><span></span><span></span>';
        
        typingDiv.appendChild(avatar);
        typingDiv.appendChild(indicator);
        
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function hideTypingIndicator() {
        const typing = document.getElementById('typing-indicator');
        if (typing) typing.remove();
    }

    // ===== 4. GÉNÉRER RÉPONSE INTELLIGENTE =====
    function generateResponse(userMessage) {
        const message = userMessage.toLowerCase().trim();
        
        // Liste de tous les mots clés possibles
        const motsCles = {
            bonjour: ['bonjour', 'salut', 'hello', 'bonsoir', 'coucou', 'hey', 'bsr'],
            aide: ['aide', 'help', 'aider', 'que faire', 'comment', 'problème'],
            statistiques: ['statistique', 'stats', 'chiffre', 'nombre', 'combien', 'total', 'bilan'],
            urgences: ['urgence', 'urgent', 'numéro', 'appeler', 'téléphone', 'contact', 'appel', 'samu', 'pompier', 'police', 'secours'],
            zones: ['zone', 'rouge', 'orange', 'vert', 'couleur', 'infecté', 'risque'],
            
            // Noms des communes
            cocody: ['cocody'],
            plateau: ['plateau'],
            yopougon: ['yopougon', 'yop'],
            abobo: ['abobo'],
            treichville: ['treichville', 'treich'],
            adjamé: ['adjamé', 'adjame'],
            koumassi: ['koumassi'],
            portbouet: ['port-bouët', 'port bouet', 'portbouet'],
            marcory: ['marcory'],
            bingerville: ['bingerville'],
            anyama: ['anyama'],
            songon: ['songon'],
            attecoube: ['attécoubé', 'attecoube'],
            
            signaler: ['signaler', 'cas', 'malade', 'infecté', 'covid', 'symptôme', 'toux', 'fievre', 'fatigue'],
            prevention: ['prévention', 'prevention', 'conseil', 'geste', 'masque', 'distance', 'se laver'],
            merci: ['merci', 'thanks', 'thank'],
            au_revoir: ['au revoir', 'bye', 'ciao', 'a plus']
        };
        
        // Vérifier quel mot clé est présent
        let reponse = "";
        
        if (contientMot(message, motsCles.bonjour)) {
            reponse = "Bonjour ! 👋 Je suis votre assistant santé. Comment puis-je vous aider ? Vous pouvez me poser des questions sur :\n• Les statistiques\n• Une commune spécifique\n• Les numéros d'urgence\n• La prévention";
        }
        else if (contientMot(message, motsCles.aide)) {
            reponse = "🤖 **Comment puis-je vous aider ?**\n\n" +
                     "• Tapez le **nom d'une commune** (ex: Cocody, Yopougon, Plateau) pour voir sa situation\n" +
                     "• Tapez **'statistiques'** pour voir le bilan global\n" +
                     "• Tapez **'urgences'** pour les numéros importants\n" +
                     "• Tapez **'zones rouges'** pour lister les zones infectées\n" +
                     "• Tapez **'signaler'** pour déclarer un cas\n" +
                     "• Tapez **'prévention'** pour les conseils sanitaires";
        }
        else if (contientMot(message, motsCles.statistiques)) {
            const rouges = communes.filter(c => c.statut === 'rouge').length;
            const oranges = communes.filter(c => c.statut === 'orange').length;
            const vertes = communes.filter(c => c.statut === 'vert').length;
            const totalCas = communes.reduce((sum, c) => sum + c.cas, 0);
            
            reponse = `📊 **Bilan sanitaire Abidjan**\n\n` +
                      `🔴 Zones rouges (infectées): ${rouges}\n` +
                      `🟠 Zones oranges (à risque): ${oranges}\n` +
                      `🟢 Zones vertes (saines): ${vertes}\n` +
                      `🦠 Total cas confirmés: ${totalCas}\n\n` +
                      `Dernière mise à jour: ${new Date().toLocaleDateString()}`;
        }
        else if (contientMot(message, motsCles.urgences)) {
            reponse = "📞 **Numéros d'urgence à Abidjan**\n\n" +
                      "🚑 **SAMU:** 185\n" +
                      "🚒 **Pompiers:** 180\n" +
                      "🛡️ **Police:** 170\n" +
                      "💚 **Numéro vert COVID-19:** 101\n" +
                      "🏥 **CHU de Treichville:** 21 23 42 12\n\n" +
                      "Ces numéros sont gratuits et disponibles 24h/24.";
        }
        else if (contientMot(message, motsCles.zones)) {
            const rouges = communes.filter(c => c.statut === 'rouge').map(c => c.nom);
            const oranges = communes.filter(c => c.statut === 'orange').map(c => c.nom);
            
            if (message.includes('rouge')) {
                reponse = `🔴 **Zones infectées (rouge):**\n` + (rouges.length > 0 ? rouges.join(', ') : "Aucune zone rouge");
            } else if (message.includes('orange')) {
                reponse = `🟠 **Zones à risque (orange):**\n` + (oranges.length > 0 ? oranges.join(', ') : "Aucune zone orange");
            } else if (message.includes('vert')) {
                const vertes = communes.filter(c => c.statut === 'vert').map(c => c.nom);
                reponse = `🟢 **Zones saines (vert):**\n` + vertes.join(', ');
            } else {
                reponse = `🔴 Rouges: ${communes.filter(c => c.statut === 'rouge').length}\n` +
                          `🟠 Oranges: ${communes.filter(c => c.statut === 'orange').length}\n` +
                          `🟢 Vertes: ${communes.filter(c => c.statut === 'vert').length}`;
            }
        }
        else if (contientMot(message, motsCles.signaler)) {
            messageCount++;
            if (messageCount === 1) {
                reponse = "📝 **Merci de votre signalement.**\n\nPour mieux vous aider, pouvez-vous préciser :\n• La commune concernée\n• Le type de cas (symptômes, contact, test positif)\n• Votre numéro de téléphone (optionnel)";
            } else if (messageCount === 2) {
                reponse = "✅ **Signalement enregistré !**\n\nUn agent de santé va vous contacter dans les plus brefs délais. Restez chez vous et suivez les consignes sanitaires.\n\nNuméro de suivi: SIG-" + Math.floor(1000 + Math.random() * 9000);
            } else {
                reponse = "Votre signalement a bien été transmis aux autorités sanitaires. Merci de votre collaboration !";
            }
        }
        else if (contientMot(message, motsCles.prevention)) {
            reponse = "🧼 **Gestes barrières à respecter**\n\n" +
                      "✅ Portez un masque dans les lieux publics\n" +
                      "✅ Lavez-vous régulièrement les mains\n" +
                      "✅ Gardez 1 mètre de distance\n" +
                      "✅ Aérez les pièces régulièrement\n" +
                      "✅ Évitez les rassemblements\n" +
                      "✅ Consultez en cas de symptômes\n\n" +
                      "Ensemble, protégeons-nous ! 💪";
        }
        else if (contientMot(message, motsCles.merci)) {
            reponse = "Je vous en prie ! 😊 N'hésitez pas si vous avez d'autres questions. Restez en bonne santé !";
        }
        else if (contientMot(message, motsCles.au_revoir)) {
            reponse = "Au revoir ! Prenez soin de vous. 👋";
        }
        else {
            // Vérifier si c'est une commune
            let communeTrouvee = null;
            for (let [key, mots] of Object.entries(motsCles)) {
                if (key !== 'bonjour' && key !== 'aide' && key !== 'statistiques' && 
                    key !== 'urgences' && key !== 'zones' && key !== 'signaler' && 
                    key !== 'prevention' && key !== 'merci' && key !== 'au_revoir') {
                    if (contientMot(message, mots)) {
                        communeTrouvee = communes.find(c => c.nom.toLowerCase() === key);
                        break;
                    }
                }
            }
            
            if (communeTrouvee) {
                reponse = `📍 **${communeTrouvee.nom}**\n\n` +
                          `Statut: **${communeTrouvee.statut.toUpperCase()}**\n` +
                          `Cas confirmés: **${communeTrouvee.cas}**\n` +
                          `Situation: ${communeTrouvee.statut === 'rouge' ? '🔴 Zone infectée - Évitez les déplacements' : 
                                        communeTrouvee.statut === 'orange' ? '🟠 Zone à risque - Restez vigilant' : 
                                        '🟢 Zone saine - Continuez les gestes barrières'}\n\n` +
                          `Dernière mise à jour: ${new Date().toLocaleDateString()}`;
            } else {
                reponse = "🤔 Désolé, je n'ai pas bien compris.\n\n" +
                          "Vous pouvez me demander :\n" +
                          "• Les statistiques globales\n" +
                          "• La situation d'une commune (ex: Cocody)\n" +
                          "• Les numéros d'urgence\n" +
                          "• Comment signaler un cas\n" +
                          "• Les gestes de prévention\n\n" +
                          "Tapez **'aide'** pour voir tout ce que je sais faire !";
            }
        }
        
        return reponse;
    }
    
    // Fonction pour vérifier si le message contient un des mots
    function contientMot(message, mots) {
        return mots.some(mot => message.includes(mot));
    }

    // ===== 5. ENVOYER UN MESSAGE =====
    function sendMessage() {
        const message = chatInput.value.trim();
        if (message === '') return;
        
        addMessage(message, true);
        chatInput.value = '';
        
        chatInput.disabled = true;
        chatSend.disabled = true;
        
        showTypingIndicator();
        
        setTimeout(() => {
            hideTypingIndicator();
            const response = generateResponse(message);
            addMessage(response, false);
            
            chatInput.disabled = false;
            chatSend.disabled = false;
            chatInput.focus();
        }, 1500);
    }

    // ===== 6. OPTIONS RAPIDES =====
    if (quickOptions.length > 0) {
        quickOptions.forEach(option => {
            option.addEventListener('click', function() {
                chatInput.value = this.getAttribute('data-message');
                sendMessage();
            });
        });
    }

    // ===== 7. GESTION DES ÉVÉNEMENTS =====
    if (chatButton) {
        chatButton.addEventListener('click', function() {
            chatContainer.style.display = 'flex';
            chatButton.style.display = 'none';
            if (chatBadge) chatBadge.style.display = 'none';
            setTimeout(() => chatInput.focus(), 300);
        });
    }

    if (closeChat) {
        closeChat.addEventListener('click', function() {
            chatContainer.style.display = 'none';
            chatButton.style.display = 'flex';
        });
    }

    if (minimizeChat) {
        minimizeChat.addEventListener('click', function() {
            if (!isMinimized) {
                chatContainer.style.height = '60px';
                const messages = chatContainer.querySelector('.chat-messages');
                const footer = chatContainer.querySelector('.chat-footer');
                if (messages) messages.style.display = 'none';
                if (footer) footer.style.display = 'none';
                minimizeChat.textContent = '□';
                isMinimized = true;
            } else {
                chatContainer.style.height = '550px';
                const messages = chatContainer.querySelector('.chat-messages');
                const footer = chatContainer.querySelector('.chat-footer');
                if (messages) messages.style.display = 'block';
                if (footer) footer.style.display = 'block';
                minimizeChat.textContent = '−';
                isMinimized = false;
            }
        });
    }

    if (chatSend) {
        chatSend.addEventListener('click', sendMessage);
    }

    if (chatInput) {
        chatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendMessage();
        });
    }
});

// ========== CHARGEMENT INITIAL ==========
afficherCommunes();
mettreAJourStatistiques();
identifierZonesInfectees();
demanderPermissionNotifications();

// Rendre les fonctions disponibles dans la console
window.simulerAlerte = simulerAlerte;
window.toggleSurveillance = toggleSurveillance;
window.demarrerSurveillance = demarrerSurveillance;
window.arreterSurveillance = arreterSurveillance;

console.log("✅ Code chargé avec succès");