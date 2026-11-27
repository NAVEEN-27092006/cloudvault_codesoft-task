import { supabase, bucketName } from './backend/src/config/storage.js';

try {
    console.log('Bucket configured:', bucketName);

    const { data: buckets, error: listError } =
        await supabase.storage.listBuckets();

    if (listError) throw listError;

    const bucket = buckets.find(b => b.name === bucketName);

    if (!bucket) {
        throw new Error('Configured bucket not found: ' + bucketName);
    }

    console.log('Bucket found:', bucket.name);
    console.log('Private bucket:', !bucket.public);

    const testName = 'cloudvault-test-' + Date.now() + '.txt';
    const testContent = Buffer.from('CloudVault cloud storage test');

    const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(testName, testContent, {
            contentType: 'text/plain'
        });

    if (uploadError) throw uploadError;

    console.log('Cloud upload: SUCCESS');

    const { data, error: downloadError } = await supabase.storage
        .from(bucketName)
        .download(testName);

    if (downloadError) throw downloadError;

    console.log('Cloud download:', await data.text());

    const { error: deleteError } = await supabase.storage
        .from(bucketName)
        .remove([testName]);

    if (deleteError) throw deleteError;

    console.log('Test file cleanup: SUCCESS');
    console.log('\nSUPABASE STORAGE TEST PASSED!');

} catch (error) {
    console.error('STORAGE TEST FAILED:', error.message);
    process.exitCode = 1;
}
