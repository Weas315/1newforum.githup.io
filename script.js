// =========================================================
// I. VERİ VE DOM SEÇİMLERİ
// =========================================================

const form = document.getElementById("postForm");
const postListEl = document.getElementById("postList"); 
const totalPostsEl = document.getElementById("totalPosts");

// Kaydolma DOM Seçimleri
const signupForm = document.getElementById('signupForm');
const signupMessageEl = document.getElementById('signup-message'); 

// Modal DOM Seçimleri
const profileModal = document.getElementById('profileModal');
const modalUsernameEl = document.getElementById('modalUsername');
const statRankEl = document.getElementById('statRank');
const statPostsEl = document.getElementById('statPosts');
const statLikesEl = document.getElementById('statLikes');
const statBadgesEl = document.getElementById('statBadges'); 

// Tema DOM Seçimi
const themeToggle = document.getElementById('themeToggle'); 
const body = document.body;

// Veri Yapıları (Local Storage'dan yükle)
let posts = JSON.parse(localStorage.getItem("posts")) || []; 
let totalSentPosts = parseInt(localStorage.getItem("totalSentPosts")) || 0;
let editingIndex = null; 

// Kullanıcı Bazlı Veriler ve ROZET SAYAÇLARI
let userPostsCount = JSON.parse(localStorage.getItem("userPostsCount")) || {};       
let registeredUsers = JSON.parse(localStorage.getItem("registeredUsers")) || [];     
let userBadges = JSON.parse(localStorage.getItem("userBadges")) || {};               
let userReportCount = JSON.parse(localStorage.getItem("userReportCount")) || {};     
let userTotalLikes = JSON.parse(localStorage.getItem("userTotalLikes")) || {};       
let userFirstPostDate = JSON.parse(localStorage.getItem("userFirstPostDate")) || {}; 


// =========================================================
// I-B. ROZET VE RÜTBE TANIMLARI
// =========================================================

const BADGES = {
    FOUNDER: { name: 'Kurucu Üye', class: 'founder', icon: 'fas fa-trophy' }, 
    CHATTY: { name: 'Sohbet Sever', class: 'chatty', icon: 'fas fa-comment' }, 
    TESTER: { name: 'Gönüllü Testçi', class: 'tester', icon: 'fas fa-bug' },
    SOCIAL: { name: 'Sosyal Keşif', class: 'social', icon: 'fas fa-heart' },
    SILVER: { name: 'Gümüş Parmak', class: 'silver', icon: 'fas fa-medal' },
};

const ranks = [
    { count: 50, name: 'FORUM UZMANI', cssClass: 'rank-expert' },
    { count: 10, name: 'Aktif Üye', cssClass: 'rank-active' },
    { count: 0, name: 'Yeni Üye', cssClass: 'rank-new' }
];

function getRank(posts, username) {
    const MODERATOR_USERNAME = "Şervan BUL"; 

    if (username === MODERATOR_USERNAME) {
        return { name: 'MODERATÖR', cssClass: 'rank-moderator' };
    }

    for (const rank of ranks) {
        if (posts >= rank.count) {
            return rank;
        }
    }
    return ranks[ranks.length - 1]; 
}

// Sayfa yüklendiğinde
window.addEventListener("load", () => {
    setInitialTheme(); 
    renderGeneralPosts();
    updateTotalPosts();
});


// =========================================================
// II. TEMA YÖNETİMİ İŞLEVLERİ
// =========================================================

function setInitialTheme() {
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme === 'dark') {
        body.classList.add('dark-mode');
        if(themeToggle) themeToggle.textContent = 'Aydınlık Moda Geç';
    } else {
        body.classList.remove('dark-mode');
        if(themeToggle) themeToggle.textContent = 'Karanlık Moda Geç';
    }
}

function toggleTheme() {
    body.classList.toggle('dark-mode');
    const isDarkMode = body.classList.contains('dark-mode');
    
    if(themeToggle) themeToggle.textContent = isDarkMode ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç';
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
}

if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
}


// =========================================================
// III. FORM GÖNDERME İŞLEVİ
// =========================================================
form.addEventListener("submit", function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const message = document.getElementById("message").value.trim();

    if (username === "" || message === "") {
        alert("Lütfen Kullanıcı Adı ve Mesaj alanlarını doldurun.");
        return;
    }

    if (editingIndex !== null) {
        updateGeneralPost(username, message);
    } 
    else {
        createNewPost(username, message);
    }
    
    form.reset();
    
    if (editingIndex !== null) {
        editingIndex = null;
        form.querySelector('button[type="submit"]').textContent = "Gönder";
    }
});


// =========================================================
// IV. OLUŞTURMA İŞLEVLERİ
// =========================================================

function createNewPost(username, message) {
    const time = new Date().toLocaleString("tr-TR");
    const newPost = { username, message, time, likes: 0 };

    posts.unshift(newPost);
    localStorage.setItem("posts", JSON.stringify(posts));
    
    increaseTotalPosts();
    increaseUserPostCount(username); // 🧮 Sohbet Sever Sayacı Arttı
    
    // 🧮 Gümüş Parmak için ilk post tarihini kaydet
    if (!userFirstPostDate[username]) {
        userFirstPostDate[username] = new Date().getTime();
        localStorage.setItem("userFirstPostDate", JSON.stringify(userFirstPostDate));
    }
    
    checkBadgesOnPost(username);
    
    renderGeneralPosts();
}

function updateGeneralPost(username, message) {
    const time = new Date().toLocaleString("tr-TR");
    posts[editingIndex].username = username;
    posts[editingIndex].message = message;
    posts[editingIndex].time = time; 

    localStorage.setItem("posts", JSON.stringify(posts));
    renderGeneralPosts();
}


// =========================================================
// IV-B. ROZET KAZANIM MANTIĞI (TÜM KONTROLLER)
// =========================================================

function checkBadgesOnPost(username) {
    
    // 1. Kurucu Üye Kontrolü (Sadece kayıt anında atanmış olmalı. Tekrar kontrol ediliyor.)
    if (registeredUsers.includes(username) && !hasBadge(username, 'FOUNDER')) {
        grantBadge(username, 'FOUNDER'); 
    }

    // 2. Sohbet Sever Kontrolü (50 mesaj)
    if ((userPostsCount[username] || 0) >= 50 && !hasBadge(username, 'CHATTY')) {
        grantBadge(username, 'CHATTY');
    }
    
    // 3. Gönüllü Testçi Kontrolü (5 rapor)
    // Raporlama fonksiyonunda kontrol ediliyor, burada sadece yedek olarak duruyor
    if ((userReportCount[username] || 0) >= 5 && !hasBadge(username, 'TESTER')) {
        grantBadge(username, 'TESTER');
    }

    // 4. Sosyal Keşif Kontrolü (100 beğeni)
    // Beğeni fonksiyonunda kontrol ediliyor, burada sadece yedek olarak duruyor
    if ((userTotalLikes[username] || 0) >= 100 && !hasBadge(username, 'SOCIAL')) {
        grantBadge(username, 'SOCIAL');
    }
    
    // 5. Gümüş Parmak Rozeti Kontrolü (30 gün)
    checkSilverBadge(username);
}

function checkSilverBadge(username) {
    if (hasBadge(username, 'SILVER')) return;

    if (!userFirstPostDate[username]) {
        return; 
    }

    const firstDate = userFirstPostDate[username];
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;

    if (new Date().getTime() - firstDate >= thirtyDaysInMs) {
        grantBadge(username, 'SILVER');
    }
}

function hasBadge(username, badgeKey) {
    return (userBadges[username] || []).includes(badgeKey);
}

function grantBadge(username, badgeKey) {
    if (!userBadges[username]) {
        userBadges[username] = [];
    }
    if (!hasBadge(username, badgeKey)) {
        userBadges[username].push(badgeKey);
        localStorage.setItem("userBadges", JSON.stringify(userBadges));
        alert(`${username} Tebrikler! "${BADGES[badgeKey].name}" rozetini kazandınız!`);
        renderGeneralPosts(); 
    }
}


// =========================================================
// V. GÖRÜNTÜLEME (RENDER) İŞLEVLERİ
// =========================================================

function generateUserBadgesHTML(username) {
    const userBadgesList = userBadges[username] || [];
    if (userBadgesList.length === 0) return '';

    let badgeHTML = '<div class="badges-container">';
    
    userBadgesList.forEach(badgeKey => {
        const badgeInfo = BADGES[badgeKey];
        if (badgeInfo) {
            badgeHTML += `
                <span class="badge ${badgeInfo.class}" title="${badgeInfo.name}">
                    <i class="${badgeInfo.icon}"></i> ${badgeInfo.name}
                </span>
            `;
        }
    });

    badgeHTML += '</div>';
    return badgeHTML;
}

function renderGeneralPosts() {
    postListEl.innerHTML = ""; 

    posts.forEach((post, index) => {
        const userCount = userPostsCount[post.username] || 0;
        const rankInfo = getRank(userCount, post.username); 
        const userBadgesHTML = generateUserBadgesHTML(post.username);

        const postDiv = document.createElement("div");
        postDiv.classList.add("post-item");

        postDiv.innerHTML = `
            <div class="post-header">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="post-username ${rankInfo.cssClass}" onclick="showProfile('${post.username}')" style="cursor: pointer;">@${post.username}</span>
                    <span class="post-rank">(${rankInfo.name} - ${userCount} mesaj)</span>
                </div>
                ${userBadgesHTML} 
                <span class="post-time">${post.time}</span>
            </div>
            <p class="post-message">${post.message}</p>
            <div class="post-actions" style="display:flex; justify-content:flex-end; align-items:center; gap:10px; margin-top: 10px; border-top: 1px dotted #eee; padding-top: 5px;">
                <button onclick="likePost(${index})" style="background: none; border: none; cursor: pointer; font-size: 1.2em;">👍</button>
                <span style="font-weight: bold;">${posts[index].likes}</span>
                
                <button class="report-btn" onclick="reportPost(${index})">Raporla</button> 
                
                <button class="edit-btn" onclick="editPost(${index})">Düzenle</button>
                <button class="delete-btn" onclick="deletePost(${index})">Sil</button>
            </div>
        `;
        postListEl.appendChild(postDiv); 
    });
}


// =========================================================
// VI. YARDIMCI İŞLEVLER
// =========================================================

function increaseUserPostCount(username) {
    userPostsCount[username] = (userPostsCount[username] || 0) + 1;
    localStorage.setItem("userPostsCount", JSON.stringify(userPostsCount));
}

function reportPost(index) {
    const postToReport = posts[index];
    
    if (!confirm(`"@${postToReport.username}" adlı kullanıcının mesajını raporlamak istediğinizden emin misiniz?`)) {
        return;
    }

    const reportingUser = document.getElementById("username").value.trim();
    
    if (reportingUser === "") {
        alert("Raporlama yapmak için lütfen 'Gönderi At' alanına kendi kullanıcı adınızı yazın.");
        return;
    }
    if (reportingUser === postToReport.username) {
        alert("Kendinize ait mesajları raporlayamazsınız.");
        return;
    }

    // 🧮 Gönüllü Testçi Sayacı Arttı
    userReportCount[reportingUser] = (userReportCount[reportingUser] || 0) + 1;
    localStorage.setItem("userReportCount", JSON.stringify(userReportCount));

    // Rozet Kontrolü (TESTER - 5 rapor)
    if (userReportCount[reportingUser] >= 5 && !hasBadge(reportingUser, 'TESTER')) {
        grantBadge(reportingUser, 'TESTER');
    }
    
    alert(`Mesaj başarıyla raporlandı!\nRapor Sayısı: ${userReportCount[reportingUser]}\nRaporunuz için teşekkür ederiz.`);
}

function likePost(i) {
    posts[i].likes++;
    localStorage.setItem("posts", JSON.stringify(posts));
    
    const likedUsername = posts[i].username;
    // 🧮 Sosyal Keşif Sayacı Arttı
    userTotalLikes[likedUsername] = (userTotalLikes[likedUsername] || 0) + 1;
    localStorage.setItem("userTotalLikes", JSON.stringify(userTotalLikes));

    // Rozet Kontrolü (SOCIAL - 100 beğeni)
    if (userTotalLikes[likedUsername] >= 100 && !hasBadge(likedUsername, 'SOCIAL')) {
        grantBadge(likedUsername, 'SOCIAL');
    }

    renderGeneralPosts();
}

function showProfile(username) {
    const userCount = userPostsCount[username] || 0;
    const rankInfo = getRank(userCount, username); 
    const userPosts = posts.filter(post => post.username === username);
    const totalLikes = userPosts.reduce((sum, post) => sum + post.likes, 0);
    const profileBadgesHTML = generateUserBadgesHTML(username);

    modalUsernameEl.textContent = `@${username}`;
    statRankEl.textContent = rankInfo.name;
    statRankEl.className = rankInfo.cssClass; 
    statPostsEl.textContent = userCount;
    statLikesEl.textContent = totalLikes;
    statBadgesEl.innerHTML = profileBadgesHTML || "Henüz rozet yok."; 

    profileModal.style.display = "block";
}

function closeProfileModal() {
    profileModal.style.display = "none";
}

window.onclick = function(event) {
    if (event.target == profileModal) {
        closeProfileModal();
    }
}

function deletePost(i) {
    if (!confirm("Bu mesajı silmek istediğinizden emin misiniz?")) return;
    
    const username = posts[i].username;

    posts.splice(i, 1);
    localStorage.setItem("posts", JSON.stringify(posts));
    
    // Mesaj silindiğinde sayaç düşürülmelidir.
    if (userPostsCount[username] && userPostsCount[username] > 0) {
        userPostsCount[username] -= 1;
        localStorage.setItem("userPostsCount", JSON.stringify(userPostsCount));
    }
    
    renderGeneralPosts();
}

function editPost(i) {
    document.getElementById("username").value = posts[i].username;
    document.getElementById("message").value = posts[i].message;
    editingIndex = i; 
    
    form.querySelector('button[type="submit"]').textContent = "Mesajı Güncelle";
    
    form.scrollIntoView({ behavior: 'smooth' }); 
}

function increaseTotalPosts() {
    totalSentPosts++;
    localStorage.setItem("totalSentPosts", totalSentPosts);
    updateTotalPosts();
}
function updateTotalPosts() {
    totalPostsEl.textContent = "Toplam gönderilen mesaj: " + totalSentPosts;
}


// =========================================================
// VII. KAYDOLMA İŞLEVİ
// =========================================================

if (signupForm) {
    signupForm.addEventListener('submit', function(event) {
        event.preventDefault();
        
        const username = document.getElementById('regUsername').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value.trim();
        
        // Basit Kontroller
        if (username.length < 3 || password.length < 6) {
            displaySignupMessage("Kullanıcı adı 3, şifre 6 karakterden uzun olmalıdır.", "red");
            return;
        }

        if (registeredUsers.includes(username)) {
            displaySignupMessage(`Kullanıcı adı "${username}" zaten alınmış.`, "orange");
            return;
        }
        
        // Kayıt başarılı
        registeredUsers.push(username);
        localStorage.setItem("registeredUsers", JSON.stringify(registeredUsers));
        
        // 🏆 Kurucu Üye rozetini ver
        grantBadge(username, 'FOUNDER'); 

        displaySignupMessage(`Başarıyla kaydoldunuz, ${username}! Siz bir Kurucu Üyesiniz.`, "green");
        
        signupForm.reset();
        renderGeneralPosts(); 
    });
}

function displaySignupMessage(message, color) {
    signupMessageEl.textContent = message;
    signupMessageEl.style.backgroundColor = color;
    signupMessageEl.classList.remove('hidden');
    
    setTimeout(() => {
        signupMessageEl.classList.add('hidden');
    }, 5000);
}