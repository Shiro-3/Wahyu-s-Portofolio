// =========================================
// 1. DATA PORTOFOLIO FOTO
// Ganti URL di bawah dengan path lokal Anda, misal: 'assets/images/foto1-after.jpg'
// =========================================
const photoData = [
    {
        id: 1,
        title: "Moody Botanical Leaf",
        category: "nature",
        categoryLabel: "Nature & Macro",
        beforeImg: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=900&q=60&sat=-60",
        afterImg: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=900&q=85",
        description: "Penyesuaian kurva tone gelap (deep emerald) dan peningkatan kontras tekstur daun.",
        software: "Adobe Lightroom",
        tone: "Deep Moody Green"
    },
    {
        id: 2,
        title: "Neon Night Street",
        category: "street",
        categoryLabel: "Street & Night",
        beforeImg: "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=900&q=60&sat=-80",
        afterImg: "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=900&q=85",
        description: "Pemisahan warna cyan-orange pada lampu jalan malam hari serta pengurangan noise.",
        software: "Lightroom & Snapseed",
        tone: "Cyber Teal & Amber"
    },
    {
        id: 3,
        title: "Warm Golden Portrait",
        category: "retouching",
        categoryLabel: "Retouching",
        beforeImg: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=60&sat=-50",
        afterImg: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85",
        description: "Skin retouching natural dengan mempertahankan tekstur kulit dan koreksi white balance hangat.",
        software: "Adobe Lightroom",
        tone: "Warm Film"
    },
    {
        id: 4,
        title: "Cinematic Urban Architecture",
        category: "color-grading",
        categoryLabel: "Color Grading",
        beforeImg: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=60&sat=-70",
        afterImg: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85",
        description: "Color grading monokromatik kebiruan untuk menonjolkan garis geometris bangunan.",
        software: "Adobe Lightroom",
        tone: "Cold Steel Blue"
    }
];

// =========================================
// 2. INISIALISASI DOM & TEMA (DARK/LIGHT)
// =========================================
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById("theme-toggle");
const galleryGrid = document.getElementById("gallery-grid");
const filterBtns = document.querySelectorAll(".filter-btn");

// Cek preferensi tema tersimpan
const savedTheme = localStorage.getItem("portfolio-theme") || "dark";
htmlEl.setAttribute("data-theme", savedTheme);

themeToggleBtn.addEventListener("click", () => {
    const currentTheme = htmlEl.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    htmlEl.setAttribute("data-theme", newTheme);
    localStorage.setItem("portfolio-theme", newTheme);
});

// Set Tahun Footer
document.getElementById("year").textContent = new Date().getFullYear();

// =========================================
// 3. RENDER GALERI & FILTER KATEGORI
// =========================================
function renderGallery(filter = "all") {
    galleryGrid.innerHTML = "";

    const filteredPhotos = filter === "all"
        ? photoData
        : photoData.filter(photo => photo.category === filter);

    filteredPhotos.forEach(photo => {
        const card = document.createElement("article");
        card.className = "photo-card";
        card.innerHTML = `
            <img src="${photo.afterImg}" alt="${photo.title}" loading="lazy">
            <div class="photo-overlay">
                <span>${photo.categoryLabel}</span>
                <h3>${photo.title}</h3>
            </div>
        `;
        card.addEventListener("click", () => openLightbox(photo));
        galleryGrid.appendChild(card);
    });
}

filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        filterBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        renderGallery(btn.dataset.filter);
    });
});

// =========================================
// 4. LIGHTBOX MODAL & BEFORE/AFTER SLIDER
// =========================================
const modal = document.getElementById("lightbox-modal");
const modalCloseBtn = document.getElementById("modal-close");
const modalCloseBg = document.getElementById("modal-close-bg");

const imgBefore = document.getElementById("img-before");
const imgAfter = document.getElementById("img-after");
const beforeWrapper = document.getElementById("ba-before-wrapper");
const baHandle = document.getElementById("ba-handle");
const baRange = document.getElementById("ba-range");

function updateSliderPosition(value) {
    // Potong gambar Before sesuai persentase slider
    beforeWrapper.style.clipPath = `inset(0 ${100 - value}% 0 0)`;
    baHandle.style.left = `${value}%`;
}

baRange.addEventListener("input", (e) => {
    updateSliderPosition(e.target.value);
});

function openLightbox(photo) {
    imgBefore.src = photo.beforeImg;
    imgAfter.src = photo.afterImg;
    
    document.getElementById("modal-category").textContent = photo.categoryLabel;
    document.getElementById("modal-title").textContent = photo.title;
    document.getElementById("modal-desc").textContent = photo.description;
    document.getElementById("modal-software").textContent = photo.software;
    document.getElementById("modal-tone").textContent = photo.tone;

    // Reset slider ke tengah (50%) setiap kali foto dibuka
    baRange.value = 50;
    updateSliderPosition(50);

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden"; // Kunci scroll halaman belakang
}

function closeLightbox() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

modalCloseBtn.addEventListener("click", closeLightbox);
modalCloseBg.addEventListener("click", closeLightbox);

// Tutup modal dengan tombol Escape
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
        closeLightbox();
    }
});

// Render awal saat halaman dimuat
renderGallery();