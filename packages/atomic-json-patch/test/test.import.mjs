// MODULES //

import tape from 'tape';
import { formatPointer, parsePointer } from 'atomic-json-patch';


// TESTS //

tape( 'import: the package can be imported by name', function test( t ) {
	t.deepEqual( parsePointer( '/a~1b/0' ), [ 'a/b', '0' ], 'returns expected value' );
	t.strictEqual( formatPointer( [ 'a/b', '0' ] ), '/a~1b/0', 'returns expected value' );
	t.end();
});
