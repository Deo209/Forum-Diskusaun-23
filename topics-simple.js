// ==========================================
// SIMPLE STORAGE - LocalStorage (Tanpa Database)
// ==========================================
const STORAGE_KEY = 'forum_topics';

// Ambil semua topics dari LocalStorage
function getTopics() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
        console.log('📂 Storage kosong, return []');
        return [];
    }
    const topics = JSON.parse(data);
    console.log(`✅ Ambil ${topics.length} topics dari LocalStorage`);
    return topics;
}

// Simpan topics ke LocalStorage
function saveTopics(topics) {
    try {
        const jsonString = JSON.stringify(topics);
        const sizeInKB = (jsonString.length / 1024).toFixed(2);
        const sizeInMB = (jsonString.length / (1024 * 1024)).toFixed(2);
        
        console.group('💾 SAVING TO LOCALSTORAGE');
        console.log(`Total topics: ${topics.length}`);
        console.log(`Data size: ${sizeInKB} KB (${sizeInMB} MB)`);
        
        // Calculate image data
        let totalImageData = 0;
        topics.forEach(topic => {
            topic.presenters.forEach(presenter => {
                if (presenter.image && presenter.image.length > 10) {
                    totalImageData += presenter.image.length;
                }
            });
        });
        console.log(`Image data total: ${(totalImageData / 1024).toFixed(2)} KB`);
        
        if (sizeInKB > 5000) {
            console.warn(`⚠️ WARNING: Data besar (${sizeInKB} KB, limit ~5MB)`);
        }
        console.groupEnd();
        
        localStorage.setItem(STORAGE_KEY, jsonString);
        console.log(`✅ Saved! Bisa cek: DevTools → Application → Local Storage → forum_topics`);
        return true;
    } catch (error) {
        console.error('❌ Error simpan topics:', error.message);
        
        if (error.name === 'QuotaExceededError') {
            alert('❌ GAGAL: Storage penuh! Gambar terlalu besar atau terlalu banyak topics.\n\nSolusi: Gunakan gambar yang lebih kecil atau hapus beberapa topics.');
        }
        
        return false;
    }
}

// Ambil topic by ID
function getTopicById(id) {
    const topics = getTopics();
    const numId = parseInt(id);
    console.log(`🔍 Mencari topic dengan ID: ${numId}`);
    console.log(`📊 Total topics: ${topics.length}`);
    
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
    const topics = getTopics();
    const filtered = topics.filter(t => t.id !== parseInt(id));
    saveTopics(filtered);
    console.log(`✅ Topik ${id} dihapus`);
}

// Tambah topic baru
async function addTopic(formData) {
    try {
        console.log('🔧 addTopic() START');
        const topics = getTopics();
        console.log(`📊 Current topics count: ${topics.length}`);
        
        const id = Date.now();
        console.log(`🆔 New topic ID: ${id}`);
        
        const presenters = [];
        for (let i = 1; i <= 3; i++) {
            const name = formData.get(`p${i}`);
            if (name) {
                console.log(`\n👤 Presenter ${i}: ${name}`);
                let image = null;
                
                // Get file input element directly from form
                const fileInput = document.querySelector(`input[name="img${i}"]`);
                console.log(`📋 fileInput element found:`, fileInput ? 'YES' : 'NO');
                
                if (fileInput && fileInput.files && fileInput.files.length > 0) {
                    const file = fileInput.files[0];
                    const fileSizeKB = (file.size / 1024).toFixed(2);
                    console.log(`📷 File selected: ${file.name} (${fileSizeKB} KB)`);
                    console.log(`📷 File type: ${file.type}`);
                    
                    // Only process if image is <= 500KB
                    if (file.size <= 500 * 1024) {
                        image = await new Promise((resolve) => {
                            const reader = new FileReader();
                            reader.onload = (e) => {
                                const base64 = e.target.result;
                                const sizeInKB = (base64.length / 1024).toFixed(2);
                                console.log(`✅ Base64 conversion SUCCESS: ${sizeInKB} KB`);
                                console.log(`📸 Image data starts with: ${base64.substring(0, 30)}...`);
                                console.log(`📊 Total Base64 length: ${base64.length} characters`);
                                resolve(base64);
                            };
                            reader.onerror = (error) => {
                                console.error(`❌ FileReader ERROR for presenter ${i}:`, error);
                                resolve(null);
                            };
                            reader.readAsDataURL(file);
                        });
                    } else {
                        console.warn(`⚠️ Image file TOO BIG (${fileSizeKB} KB > 500 KB)`);
                        console.warn(`   ➜ Presenter tetap disimpan TANPA image`);
                        image = null;
                    }
                } else {
                    console.log(`⏭️  No file selected for presenter ${i}`);
                }
                
                // Save presenter dengan atau tanpa image
                const presenterData = {
                    name: name,
                    role: formData.get(`role${i}`) || '',
                    age: formData.get(`age${i}`) || '',
                    nationality: formData.get(`nat${i}`) || '',
                    description: formData.get(`d${i}`) || '',
                    image: image  // Bisa null atau Base64 string
                };
                
                if (image) {
                    console.log(`✅ Presenter ${i} SAVED WITH IMAGE (${(image.length / 1024).toFixed(2)} KB)`);
                } else {
                    console.log(`✅ Presenter ${i} SAVED WITHOUT IMAGE`);
                }
                
                presenters.push(presenterData);
            }
        }
        
        console.log(`✅ Presenters count: ${presenters.length}`);
        
        // Log presenter images summary
        presenters.forEach((p, idx) => {
            if (p.image && p.image.length > 10) {
                console.log(`  ✅ Presenter ${idx + 1} (${p.name}): Image ${(p.image.length / 1024).toFixed(2)} KB`);
            } else {
                console.log(`  ⏭️  Presenter ${idx + 1} (${p.name}): No image`);
            }
        });
        
        // Get moderator selection
        const moderatorInput = document.querySelector('input[name="moderator"]:checked');
        const moderatorIndex = moderatorInput ? parseInt(moderatorInput.value) - 1 : null;
        console.log(`👑 Moderator selected: Index ${moderatorIndex}`);
        
        const newTopic = {
            id: id,
            title: formData.get('title'),
            description: formData.get('description'),
            presenters: presenters,
            moderatorIndex: moderatorIndex,  // null jika tidak dipilih, atau 0/1/2
            createdAt: new Date().toLocaleString('id-ID')
        };
        
        console.log(`📝 New topic: ${newTopic.title}`);
        
        topics.push(newTopic);
        console.log(`📊 Total topics setelah push: ${topics.length}`);
        
        console.log('💾 Saving to localStorage...');
        if (saveTopics(topics)) {
            console.log('✅ Topic berhasil disimpan!');
            return true;
        } else {
            console.error('❌ saveTopics() return false');
            alert('❌ Gagal simpan topik ke storage');
            return false;
        }
    } catch (error) {
        console.error('💥 Error addTopic:', error);
        console.error('📋 Stack:', error.stack);
        alert('❌ Gagal: ' + error.message);
        return false;
    }
}

// ==========================================
// COMMENTS SYSTEM
// ==========================================
const COMMENTS_STORAGE_KEY = 'forum_comments';

// Ambil semua comments untuk satu topic
function getComments(topicId) {
    const data = localStorage.getItem(COMMENTS_STORAGE_KEY);
    if (!data) {
        console.log(`💬 Tidak ada comments untuk topic ${topicId}`);
        return [];
    }
    
    const allComments = JSON.parse(data);
    const topicComments = allComments.filter(c => c.topicId === parseInt(topicId));
    console.log(`💬 Found ${topicComments.length} comments untuk topic ${topicId}`);
    return topicComments;
}

// Simpan comments ke LocalStorage
function saveComments(comments) {
    try {
        localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(comments));
        console.log(`✅ ${comments.length} comments disimpan`);
        return true;
    } catch (error) {
        console.error('❌ Error simpan comments:', error);
        return false;
    }
}

// Tambah comment baru
function addComment(topicId, name, commentText) {
    try {
        console.log(`💬 addComment() untuk topic ${topicId}`);
        
        if (!name || !commentText) {
            alert('❌ Naran no komentariu hotu must filled!');
            return false;
        }
        
        const data = localStorage.getItem(COMMENTS_STORAGE_KEY);
        const allComments = data ? JSON.parse(data) : [];
        
        const newComment = {
            id: Date.now(),
            topicId: parseInt(topicId),
            name: name,
            comment: commentText,
            createdAt: new Date().toLocaleString('id-ID')
        };
        
        allComments.push(newComment);
        
        if (saveComments(allComments)) {
            console.log(`✅ Comment berhasil disimpan! ID: ${newComment.id}`);
            return true;
        }
        
        return false;
    } catch (error) {
        console.error('❌ Error addComment:', error);
        alert('❌ Gagal: ' + error.message);
        return false;
    }
}

// Hapus comment by ID
function deleteComment(commentId) {
    try {
        console.log(`🗑️ deleteComment() ID: ${commentId}`);
        
        const data = localStorage.getItem(COMMENTS_STORAGE_KEY);
        if (!data) return false;
        
        const allComments = JSON.parse(data);
        const filtered = allComments.filter(c => c.id !== parseInt(commentId));
        
        if (saveComments(filtered)) {
            console.log(`✅ Comment ${commentId} dihapus`);
            return true;
        }
        
        return false;
    } catch (error) {
        console.error('❌ Error deleteComment:', error);
        return false;
    }
}
