/**
 * Add Dummy Facial Images to Test Users (TESTING ONLY)
 * Run this script ONLY if you want to test facial recognition features
 * By default, the seed script does NOT include facial images
 */

const { models } = require('./models');
const fs = require('fs');
const path = require('path');

async function addDummyFacialImages() {
    try {
        console.log('🖼️  Adding dummy facial images to test users...\n');

        // Find users without facial images
        const usersWithoutImages = await models.User.findAll({
            where: {
                facial_image: null
            }
        });

        console.log(`Found ${usersWithoutImages.length} users without facial images`);

        // Create a simple dummy image (1x1 pixel PNG in base64)
        const dummyImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mMsvh8PAANKAQcKT3x3AAAAAElFTkSuQmCC';
        const dummyImageBuffer = Buffer.from(dummyImageBase64, 'base64');

        let updatedCount = 0;

        for (const user of usersWithoutImages) {
            // Give each user a slightly different dummy image by adding their ID to the buffer
            const userSpecificImage = Buffer.concat([dummyImageBuffer, Buffer.from(user.id.toString())]);

            await models.User.update(
                { facial_image: userSpecificImage },
                { where: { id: user.id } }
            );

            console.log(`   ✅ Added facial image to: ${user.full_name} (${user.email})`);
            updatedCount++;
        }

        console.log(`\n🎉 Successfully added facial images to ${updatedCount} users!`);
        console.log('\n📝 Now you can test facial login with any of these accounts:');
        console.log('   - The facial recognition will work with a 10% threshold');
        console.log('   - Any face photo should match any user (for testing purposes)');

        process.exit(0);

    } catch (error) {
        console.error('❌ Error adding facial images:', error.message);
        process.exit(1);
    }
}

// Run the script
if (require.main === module) {
    addDummyFacialImages();
}

module.exports = { addDummyFacialImages };