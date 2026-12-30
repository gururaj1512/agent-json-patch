'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var copyPath = require( './../lib/copy_path.js' );


// TESTS //

tape( 'copyPath: the function copies only the arrays and objects along the path', function test( t ) {
	var document;
	var copy;

	document = {
		'items': [
			{
				'name': 'Milk',
				'tags': [ 'cold' ]
			},
			{
				'name': 'Eggs'
			}
		],
		'owner': {
			'name': 'Asha'
		}
	};
	copy = copyPath( document, [ 'items', '0', 'name' ] );

	t.deepEqual( copy.document, document, 'returns an equal document' );
	t.notEqual( copy.document, document, 'copies the root' );
	t.notEqual( copy.document.items, document.items, 'copies the array' );
	t.notEqual( copy.document.items[ 0 ], document.items[ 0 ], 'copies the parent' );
	t.strictEqual( copy.parent, copy.document.items[ 0 ], 'returns the parent inside the new document' );

	t.strictEqual( copy.document.items[ 0 ].tags, document.items[ 0 ].tags, 'shares the other properties of the parent' );
	t.strictEqual( copy.document.items[ 1 ], document.items[ 1 ], 'shares the other items' );
	t.strictEqual( copy.document.owner, document.owner, 'shares the other properties of the root' );
	t.end();
});

tape( 'copyPath: the function does not copy the value at the end of the path', function test( t ) {
	var document;
	var copy;

	document = {
		'a': {
			'b': 1
		}
	};
	copy = copyPath( document, [ 'a' ] );

	t.strictEqual( copy.parent, copy.document, 'returns the root as the parent' );
	t.strictEqual( copy.document.a, document.a, 'shares the value' );
	t.end();
});

tape( 'copyPath: the function does not check the last token', function test( t ) {
	t.deepEqual( copyPath( {}, [ 'a' ] ).parent, {}, 'accepts a missing property' );
	t.deepEqual( copyPath( [ 1 ], [ '-' ] ).parent, [ 1 ], 'accepts the end of an array' );
	t.end();
});

tape( 'copyPath: the function accepts a frozen document and returns a parent which can be changed', function test( t ) {
	var document;
	var copy;

	document = Object.freeze( {
		'tags': Object.freeze( [ 'draft' ] )
	});
	copy = copyPath( document, [ 'tags', '-' ] );
	copy.parent.push( 'sales' );

	t.deepEqual( copy.document.tags, [ 'draft', 'sales' ], 'changes the new document' );
	t.deepEqual( document.tags, [ 'draft' ], 'does not change the original document' );
	t.end();
});

tape( 'copyPath: the function throws an error if there is no parent', function test( t ) {
	var document;
	var expected;

	document = {
		'title': 'Chart',
		'none': null,
		'date': new Date(),
		'tags': [ 'draft' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/a/b/c', 'parent does not exist' );
	t.throws( copyPath.bind( null, document, [ 'a', 'b', 'c' ] ), expected, 'missing property' );

	expected = new PatchError( 'NOT_FOUND', '/toString/a', 'parent does not exist' );
	t.throws( copyPath.bind( null, document, [ 'toString', 'a' ] ), expected, 'inherited property' );

	expected = new PatchError( 'NOT_FOUND', '/title/0', 'parent is not an array or object' );
	t.throws( copyPath.bind( null, document, [ 'title', '0' ] ), expected, 'string' );

	expected = new PatchError( 'NOT_FOUND', '/title/0/0', 'parent is not an array or object' );
	t.throws( copyPath.bind( null, document, [ 'title', '0', '0' ] ), expected, 'string, further up' );

	expected = new PatchError( 'NOT_FOUND', '/none/a', 'parent is not an array or object' );
	t.throws( copyPath.bind( null, document, [ 'none', 'a' ] ), expected, 'null' );

	expected = new PatchError( 'NOT_FOUND', '/date/a', 'parent is not an array or object' );
	t.throws( copyPath.bind( null, document, [ 'date', 'a' ] ), expected, 'class instance' );

	expected = new PatchError( 'NOT_FOUND', '/tags/1/a', 'array position is out of range' );
	t.throws( copyPath.bind( null, document, [ 'tags', '1', 'a' ] ), expected, 'position out of range' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-/a', 'array position is out of range' );
	t.throws( copyPath.bind( null, document, [ 'tags', '-', 'a' ] ), expected, 'end of an array' );

	expected = new PatchError( 'NOT_FOUND', '/0', 'parent is not an array or object' );
	t.throws( copyPath.bind( null, 'Chart', [ '0' ] ), expected, 'document is a string' );
	t.throws( copyPath.bind( null, null, [ '0' ] ), expected, 'document is null' );
	t.end();
});

tape( 'copyPath: the function keeps `__proto__`, `constructor` and `prototype` as ordinary data', function test( t ) {
	var text;
	var copy;

	text = '{"__proto__":{"x":1},"constructor":1,"prototype":2,"a":3}';
	copy = copyPath( JSON.parse( text ), [ 'a' ] );

	t.strictEqual( JSON.stringify( copy.document ), text, 'keeps every key in the same order' );
	t.strictEqual( Object.getPrototypeOf( copy.document ), Object.prototype, 'does not change the prototype of the copy' );
	t.strictEqual( copy.document.x, void 0, 'does not add an inherited property' );
	t.end();
});
