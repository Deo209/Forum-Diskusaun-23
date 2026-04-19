// ==========================================
// INDEXEDDB SETUP - Kapasitas > 50MB
// ==========================================
const DB_NAME = 'ForumDB';
const DB_VERSION = 1;
const STORE_TOPICS = 'topics';
const STORE_IMAGES = 'presenters_images';

let db = null;

// Buka/Buat database IndexedDB
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onupgradeneeded = (e) => {
            const database = e.target.result;
            
            // Buat object store untuk topics
            if (!database.objectStoreNames.contains(STORE_TOPICS)) {
                database.createObjectStore(STORE_TOPICS, { keyPath: 'id' });
            }
            
            // Buat object store untuk gambar (Blob storage)
            if (!database.objectStoreNames.contains(STORE_IMAGES)) {
                database.createObjectStore(STORE_IMAGES, { keyPath: 'id' });
            }
        };
        
        request.onsuccess = (e) => {
            db = e.target.result;
            console.log('✅ IndexedDB berhasil dibuka');
            resolve(db);
        };
        
        request.onerror = (e) => {
            console.error('❌ Error buka IndexedDB', e);
            reject(e);
        };
    });
}

// Pastikan DB sudah diinit saat load
window.addEventListener('load', initDB);

// ==========================================
// FUNGSI UTAMA - TOPICS
// ==========================================

// Ambil semua topics dari IndexedDB
function getTopics() {
    return new Promise((resolve, reject) => {
        if (!db) {
            resolve([]);
            return;
        }
        
        const transaction = db.transaction([STORE_TOPICS], 'readonly');
        const store = transaction.objectStore(STORE_TOPICS);
        const request = store.getAll();
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            console.error('Error getTopics', request.error);
            reject(request.error);
        };
    });
}

// Simpan topics ke IndexedDB
function saveTopics(topics) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('Database not initialized'));
            return;
        }
        
        const transaction = db.transaction([STORE_TOPICS], 'readwrite');
        const store = transaction.objectStore(STORE_TOPICS);
        
        // Hapus yang lama, simpan yang baru
        const clearRequest = store.clear();
        
        clearRequest.onsuccess = () => {
            topics.forEach(topic => {
                store.add(topic);
            });
            
            transaction.oncomplete = () => {
                console.log(`✅ ${topics.length} topik disimpan di IndexedDB`);
                resolve();
            };
            
            transaction.onerror = () => {
                reject(new Error('Error saving topics'));
            };
        };
    });
}

// Ambil topic by ID
async function getTopicById(id) {
    const topics = await getTopics();
    const numId = parseInt(id);
    console.log(`🔍 Mencari topic dengan ID: ${id} (converted: ${numId})`);
    console.log(`📊 Total topics di DB: ${topics.length}`);
    
    if (topics.length > 0) {
        console.log(`📝 IDs yang ada:`, topics.map(t => t.id));
    }
    
    const found = topics.find(t => t.id === numId);
    
    if (found) {
        console.log(`✅ Topic ditemukan:`, found.title);
    } else {
        console.warn(`❌ Topic tidak ditemukan dengan ID ${numId}`);
    }
    
    return found;
}

// Hapus topic by ID
function deleteTopic(id) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('Database not initialized'));
            return;
        }
        
        const transaction = db.transaction([STORE_TOPICS], 'readwrite');
        const store = transaction.objectStore(STORE_TOPICS);
        const request = store.delete(parseInt(id));
        
        request.onerror = () => {
            reject(request.error);
        };
        
        transaction.oncomplete = () => {
            console.log(`✅ Topik ${id} dihapus`);
            resolve();
        };
    });
}

// ==========================================
// FUNGSI GAMBAR - Simpan Blob (Tidak Base64!)
// ==========================================

// Simpan gambar sebagai Blob (lebih efisien!)
function saveImage(imageId, blob) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('Database not initialized'));
            return;
        }
        
        const transaction = db.transaction([STORE_IMAGES], 'readwrite');
        const store = transaction.objectStore(STORE_IMAGES);
        
        const imageData = {
            id: imageId,
            blob: blob,
            type: blob.type
        };
        
        const request = store.put(imageData);
        
        request.onsuccess = () => {
            console.log(`✅ Gambar ${imageId} disimpan (${(blob.size / 1024).toFixed(2)} KB)`);
            resolve();
        };
        
        request.onerror = () => {
            reject(request.error);
        };
    });
}

// Ambil gambar as Blob
function getImage(imageId) {
    return new Promise((resolve, reject) => {
        if (!db) {
            resolve(null);
            return;
        }
        
        const transaction = db.transaction([STORE_IMAGES], 'readonly');
        const store = transaction.objectStore(STORE_IMAGES);
        const request = store.get(imageId);
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            reject(request.error);
        };
    });
}

// Konversi Blob ke URL (untuk <img src>)
function blobToURL(blob) {
    return URL.createObjectURL(blob);
}

// ==========================================
// TAMBAH TOPIC BARU - DENGAN IMAGE HANDLING
// ==========================================

async function addTopic(formData) {
    if (!db) {
        alert('❌ Database belum siap. Tunggu sebentar...');
        return null;
    }
    
    const topics = await getTopics();
    const id = Date.now();
    const presenters = [];
    
    for (let i = 1; i <= 3; i++) {
        const name = formData.get(`p${i}`);
        if (name) {
            const imgFile = formData.get(`img${i}`);
            let imageId = null;
            
            // Simpan gambar sebagai Blob (bukan base64!)
            if (imgFile && imgFile.size > 0) {
                if (!imgFile.type.startsWith('image/')) {
                    alert(`❌ File di presenter ${i} bukan gambar!`);
                    return null;
                }
                
                try {
                    // Simpan jadi Blob
                    imageId = `${id}_presenter_${i}`;
                    await saveImage(imageId, imgFile);
                    console.log(`✅ Gambar presenter ${i} disimpan di IndexedDB`);
                } catch (error) {
                    alert(`❌ Gagal simpan gambar presenter ${i}: ${error.message}`);
                    return null;
                }
            }
            
            presenters.push({
                name: formData.get(`p${i}`),
                role: formData.get(`role${i}`),
                age: formData.get(`age${i}`),
                nationality: formData.get(`nat${i}`),
                description: formData.get(`d${i}`),
                imageId: imageId  // Simpan ID, bukan base64!
            });
        }
    }
    
    const newTopic = {
        id: id,
        title: formData.get('title'),
        description: formData.get('description'),
        presenters: presenters,
        createdAt: new Date().toLocaleString('id-ID')
    };
    
    topics.push(newTopic);
    
    try {
        await saveTopics(topics);
        console.log('✅ Topic berhasil disimpan di IndexedDB');
        return newTopic;
    } catch (error) {
        alert(`❌ Gagal simpan topik: ${error.message}`);
        console.error('saveTopics error', error);
        return null;
    }
}

// ==========================================
// HELPER: Dapatkan gambar sudah ter-convert ke URL
// ==========================================

async function getPresenterImage(presenter) {
    if (!presenter.imageId) {
        return null;
    }
    
    try {
        const imageData = await getImage(presenter.imageId);
        if (imageData) {
            return blobToURL(imageData.blob);
        }
    } catch (error) {
        console.error('Error get image:', error);
    }
    
    return null;
}

