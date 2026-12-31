'use strict';

// MODULES //

var tape = require( 'tape' );
var vm = require( 'vm' );
var PatchError = require( './../lib/patch_error.js' );
var apply = require( './../lib/apply.js' );


// FUNCTIONS //

/**
* Freezes a value and everything inside it, so that any attempt to change it throws an error.
*
* @private
* @param {*} value - value to freeze
* @returns {*} same value
*/
function deepFreeze( value ) {
	if ( typeof value === 'object' && value !== null ) {
		Object.values( value ).forEach( deepFreeze );
		Object.freeze( value );
	}
	return value;
}

/**
* Returns a frozen document.
*
* @private
* @returns {Object} document
*/
function createDocument() {
	return deepFreeze( {
		'title': 'Chart',
		'tags': [ 'draft', 'sales' ],
		'owner': {
			'name': 'Asha'
		}
	});
}

/**
* Creates an operation.
*
* @private
* @param {string} op - operation name
* @param {string} path - JSON Pointer
* @param {*} [value] - value for `add`, `replace` and `test`, or the source for `move` and `copy`
* @returns {Object} frozen operation
*/
function operation( op, path, value ) {
	var out = {
		'op': op,
		'path': path
	};
	if ( op === 'move' || op === 'copy' ) {
		out.from = value;
	} else if ( op !== 'remove' ) {
		out.value = value;
	}
	return deepFreeze( out );
}

/**
* Checks that a patch fails with one error, and that nothing else is returned.
*
* @private
* @param {Object} t - test object
* @param {*} document - JSON document
* @param {*} patch - JSON Patch
* @param {Array} expected - expected code, operation, path and message
* @param {string} message - test message
*/
function fails( t, document, patch, expected, message ) {
	var error = {
		'code': expected[ 0 ],
		'operation': expected[ 1 ],
		'path': expected[ 2 ],
		'message': expected[ 3 ]
	};
	var result = {
		'ok': false,
		'errors': [ error ]
	};
	t.deepEqual( apply( document, patch ), result, message );
}

/**
* Checks that a patch gives the expected document, and that its undo patch restores the original one.
*
* @private
* @param {Object} t - test object
* @param {*} document - JSON document
* @param {Array<Object>} patch - JSON Patch
* @param {*} expected - expected document
* @param {string} message - test message
*/
function succeeds( t, document, patch, expected, message ) {
	var result;
	var undone;
	var redone;

	result = apply( document, patch );
	t.deepEqual( result.document, expected, message );

	undone = apply( result.document, result.undo );
	t.deepEqual( undone.document, document, message + ': undo restores the document' );

	redone = apply( undone.document, undone.undo );
	t.deepEqual( redone.document, expected, message + ': undoing the undo gives the new document again' );
}

/**
* Returns nested arrays.
*
* @private
* @param {PositiveInteger} depth - number of arrays
* @returns {Array} nested arrays
*/
function nestArrays( depth ) {
	return JSON.parse( '['.repeat( depth ) + ']'.repeat( depth ) );
}


// TESTS: RESULTS //

tape( 'apply: the function returns the new document and an undo patch', function test( t ) {
	var expected;
	var patch;

	patch = [
		operation( 'replace', '/title', 'Sales chart' ),
		operation( 'remove', '/tags/0' )
	];
	expected = {
		'ok': true,
		'document': {
			'title': 'Sales chart',
			'tags': [ 'sales' ],
			'owner': {
				'name': 'Asha'
			}
		},
		'undo': [
			operation( 'add', '/tags/0', 'draft' ),
			operation( 'replace', '/title', 'Chart' )
		]
	};
	t.deepEqual( apply( createDocument(), patch ), expected, 'returns expected value' );
	t.end();
});

tape( 'apply: the function supports all six operations in one patch', function test( t ) {
	var expected;
	var patch;

	patch = [
		operation( 'test', '/title', 'Chart' ),
		operation( 'add', '/tags/-', 'new' ),
		operation( 'replace', '/title', 'Sales chart' ),
		operation( 'copy', '/heading', '/title' ),
		operation( 'move', '/author', '/owner/name' ),
		operation( 'remove', '/owner' )
	];
	expected = {
		'title': 'Sales chart',
		'tags': [ 'draft', 'sales', 'new' ],
		'heading': 'Sales chart',
		'author': 'Asha'
	};
	succeeds( t, createDocument(), patch, expected, 'applies the patch' );
	t.end();
});

tape( 'apply: every operation sees the changes made by the ones before it', function test( t ) {
	var patch;

	patch = [
		operation( 'remove', '/0' ),
		operation( 'remove', '/0' )
	];
	succeeds( t, [ 'a', 'b', 'c' ], patch, [ 'c' ], 'positions move after each removal' );

	patch = [
		operation( 'add', '/a', {} ),
		operation( 'add', '/a/b', [] ),
		operation( 'add', '/a/b/-', 1 ),
		operation( 'test', '/a/b/0', 1 ),
		operation( 'move', '', '/a/b' )
	];
	succeeds( t, {}, patch, [ 1 ], 'later operations use new values' );
	t.end();
});

tape( 'apply: the function returns the same document if no operation changes it', function test( t ) {
	var document;
	var patches;
	var result;
	var i;

	document = createDocument();
	patches = [
		[],
		[ operation( 'test', '/title', 'Chart' ) ],
		[ operation( 'move', '/title', '/title' ) ],
		[ operation( 'move', '', '' ) ]
	];

	for ( i = 0; i < patches.length; i++ ) {
		result = apply( document, patches[ i ] );
		t.strictEqual( result.document, document, 'returns the same document for patch ' + i );
		t.deepEqual( result.undo, [], 'returns an empty undo patch for patch ' + i );
	}
	t.end();
});


// TESTS: ALL OR NOTHING //

tape( 'apply: the function changes nothing if any operation fails', function test( t ) {
	var document;
	var patch;
	var text;

	document = createDocument();
	text = JSON.stringify( document );
	patch = [
		operation( 'add', '/tags/-', 'new' ),
		operation( 'remove', '/owner' ),
		operation( 'replace', '', 'gone' ),
		operation( 'remove', '/author' )
	];
	fails( t, document, patch, [ 'NOT_FOUND', 3, '/author', 'parent is not an array or object' ], 'returns only the error' );
	t.strictEqual( JSON.stringify( document ), text, 'does not change the document' );
	t.end();
});

tape( 'apply: the function checks the whole patch before applying it', function test( t ) {
	var patch = [
		operation( 'remove', '/author' ),
		operation( 'test', '/title', 'wrong' ),
		operation( 'spam', '/title', 1 )
	];
	fails( t, createDocument(), patch, [ 'INVALID_PATCH', 2, null, '`op` must be `add`, `remove`, `replace`, `move`, `copy` or `test`' ], 'reports the malformed operation first' );
	t.end();
});


// TESTS: ERRORS //

tape( 'apply: the function reports the first operation which fails', function test( t ) {
	var document;
	var patch;

	document = createDocument();

	patch = [
		operation( 'test', '/title', 'Chart' ),
		operation( 'test', '/title', 'chart' ),
		operation( 'remove', '/author' )
	];
	fails( t, document, patch, [ 'TEST_FAILED', 1, '/title', 'value is not equal to the expected value' ], 'failed test' );

	patch = [ operation( 'remove', '/author' ) ];
	fails( t, document, patch, [ 'NOT_FOUND', 0, '/author', 'path does not exist' ], 'missing path' );

	patch = [ operation( 'copy', '/a', '/author' ) ];
	fails( t, document, patch, [ 'NOT_FOUND', 0, '/author', 'path does not exist' ], 'missing source' );

	patch = [ operation( 'add', 'title', 1 ) ];
	fails( t, document, patch, [ 'INVALID_POINTER', 0, 'title', 'pointer must be empty or start with `/`' ], 'bad pointer' );

	patch = [ operation( 'move', '/owner/name/first', '/owner' ) ];
	fails( t, document, patch, [ 'INVALID_PATCH', 0, '/owner/name/first', 'a value cannot be moved into itself' ], 'move into itself' );

	patch = [ operation( 'remove', '' ) ];
	fails( t, document, patch, [ 'INVALID_PATCH', 0, '', 'the whole document cannot be removed' ], 'removing the document' );
	t.end();
});

tape( 'apply: the function returns an error if the patch is not an array', function test( t ) {
	var values;
	var i;

	values = [
		void 0,
		null,
		'[]',
		5,
		true,
		{},
		operation( 'remove', '/title' ),
		{
			'length': 0
		},
		new Set(),
		new Uint8Array( 1 ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		fails( t, createDocument(), values[ i ], [ 'INVALID_PATCH', null, null, 'patch must be an array' ], 'returns an error for value ' + i );
	}
	t.end();
});

tape( 'apply: the function returns an error if an item of the patch is not an operation', function test( t ) {
	var expected;
	var values;
	var i;

	expected = [ 'INVALID_PATCH', 1, null, 'operation must be an object' ];
	values = [
		null,
		void 0,
		'remove',
		[],
		[ operation( 'remove', '/title' ) ]
	];

	for ( i = 0; i < values.length; i++ ) {
		fails( t, createDocument(), [ operation( 'remove', '/title' ), values[ i ] ], expected, 'returns an error for value ' + i );
	}
	expected[ 1 ] = 0;
	fails( t, createDocument(), new Array( 2 ), expected, 'returns an error for an array with holes' );
	t.end();
});

tape( 'apply: an error never contains values from the document or patch', function test( t ) {
	var document;
	var patches;
	var text;
	var i;

	document = {
		'a': 'secret',
		'b': [ 'secret' ]
	};
	patches = [
		[ operation( 'test', '/a', 'secret-2' ) ],
		[ operation( 'add', '/a/0', 'secret-2' ) ],
		[ operation( 'add', '/b/5', 'secret-2' ) ],
		[ operation( 'replace', '/c', 'secret-2' ) ],
		[ operation( 'add', '/c', [ 'secret-2', NaN ] ) ],
		[ operation( 'secret-2', '/c', 1 ) ],
		[ 'secret-2' ],
		'secret-2'
	];

	for ( i = 0; i < patches.length; i++ ) {
		text = JSON.stringify( apply( document, patches[ i ] ) );
		t.strictEqual( text.includes( '"ok":false' ), true, 'fails for patch ' + i );
		t.strictEqual( text.includes( 'secret' ), false, 'does not reveal a value for patch ' + i );
	}
	t.end();
});

tape( 'apply: the function throws only if the document is not JSON', function test( t ) {
	var expected;
	var values;
	var i;

	expected = new PatchError( 'INVALID_DOCUMENT', null, 'document must be a JSON value' );
	values = [
		void 0,
		NaN,
		Infinity,
		-Infinity,
		BigInt( 1 ),
		Symbol( 'a' ),
		new Date(),
		new Map(),
		new String( 'a' ),
		/a/,
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( apply.bind( null, values[ i ], [] ), expected, 'throws for value ' + i );
	}
	t.throws( apply, expected, 'throws without arguments' );
	t.end();
});

tape( 'apply: the function does not hide an unexpected error', function test( t ) {
	var document = {};
	Object.defineProperty( document, 'a', {
		'enumerable': true,
		'get': function get() {
			throw new RangeError( 'unexpected' );
		}
	});
	t.throws( apply.bind( null, document, [ operation( 'add', '/b', 1 ) ] ), RangeError, 'throws the original error' );
	t.end();
});


// TESTS: UNDO //

tape( 'apply: the undo patch restores the document', function test( t ) {
	var document;
	var patch;

	patch = [
		operation( 'add', '/-', 'c' ),
		operation( 'add', '/0', 'x' ),
		operation( 'remove', '/1' ),
		operation( 'move', '/2', '/0' ),
		operation( 'replace', '/0', 'y' )
	];
	succeeds( t, [ 'a', 'b' ], patch, [ 'y', 'c', 'x' ], 'changes to one array' );

	document = {
		'a': 1
	};
	patch = [
		operation( 'replace', '', [ 1 ] ),
		operation( 'add', '/-', 2 ),
		operation( 'add', '', 'text' )
	];
	succeeds( t, document, patch, 'text', 'replacing the whole document' );

	patch = [
		operation( 'add', '/a', 2 ),
		operation( 'add', '/a', 3 ),
		operation( 'remove', '/a' ),
		operation( 'add', '/a', 4 )
	];
	succeeds( t, document, patch, JSON.parse( '{"a":4}' ), 'changing the same property several times' );

	document = createDocument();
	patch = [
		operation( 'move', '/owner', '/owner/name' ),
		operation( 'move', '', '/owner' )
	];
	succeeds( t, document, patch, 'Asha', 'moving values onto their own parents' );
	t.end();
});

tape( 'apply: the undo patch still works after it was stored as text', function test( t ) {
	var document;
	var result;
	var patch;

	document = JSON.parse( '{"a/b":{"~":[1,null]},"":"x","__proto__":{"y":1}}' );
	patch = [
		operation( 'remove', '/a~1b' ),
		operation( 'remove', '/' )
	];
	result = JSON.parse( JSON.stringify( apply( document, patch ) ) );
	t.deepEqual( apply( result.document, result.undo ).document, document, 'restores the document' );
	t.end();
});

tape( 'apply: the undo patch restores removed values which contain forbidden keys', function test( t ) {
	var document;
	var result;
	var text;

	text = '{"car":{"constructor":"Ferrari","prototype":1,"__proto__":{"x":1}}}';
	document = JSON.parse( text );
	result = apply( document, [ operation( 'remove', '/car' ) ] );

	t.strictEqual( JSON.stringify( apply( result.document, result.undo ).document ), text, 'restores the document' );
	t.end();
});

tape( 'apply: the undo patch fails safely if a removed value was not JSON', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'date': new Date(),
		'deep': nestArrays( 1001 )
	};

	result = apply( document, [ operation( 'remove', '/date' ) ] );
	expected = [ 'INVALID_PATCH', 0, null, 'value contains something that is not JSON, such as `undefined` or a function' ];
	fails( t, result.document, result.undo, expected, 'class instance' );

	result = apply( document, [ operation( 'remove', '/deep' ) ] );
	expected = [ 'INVALID_PATCH', 0, null, 'value is more than 1,000 levels deep' ];
	fails( t, result.document, result.undo, expected, 'value which is too deep' );
	t.end();
});


// TESTS: SHARING //

tape( 'apply: the new document shares its unchanged parts with the original', function test( t ) {
	var document;
	var result;

	document = createDocument();
	result = apply( document, [ operation( 'add', '/tags/-', 'new' ) ] );

	t.notEqual( result.document, document, 'copies the root' );
	t.notEqual( result.document.tags, document.tags, 'copies the changed part' );
	t.strictEqual( result.document.owner, document.owner, 'shares the unchanged part' );
	t.end();
});

tape( 'apply: the new document shares nothing with the patch', function test( t ) {
	var expected;
	var result;
	var patch;
	var value;

	// Not frozen, as this test changes the value later:
	value = {
		'tags': [ 'draft' ]
	};
	patch = [
		{
			'op': 'add',
			'path': '/a',
			'value': value
		},
		{
			'op': 'add',
			'path': '/b',
			'value': value
		}
	];
	result = apply( {}, patch );
	value.tags.push( 'changed later' );

	expected = {
		'a': {
			'tags': [ 'draft' ]
		},
		'b': {
			'tags': [ 'draft' ]
		}
	};
	t.deepEqual( result.document, expected, 'is not affected by a later change to the patch' );
	t.notEqual( result.document.a, result.document.b, 'copies a value again for each operation' );
	t.end();
});

tape( 'apply: a later operation does not change a value which was copied, moved or kept for undo', function test( t ) {
	var document;
	var expected;
	var patch;

	document = deepFreeze( {
		'a': {
			'list': [ 1 ]
		}
	});
	patch = [
		operation( 'copy', '/b', '/a' ),
		operation( 'add', '/b/list/-', 2 ),
		operation( 'move', '/c', '/b' ),
		operation( 'add', '/c/list/-', 3 ),
		operation( 'copy', '/d', '/c' ),
		operation( 'remove', '/c/list/0' ),
		operation( 'replace', '/a', 0 )
	];
	expected = {
		'a': 0,
		'c': {
			'list': [ 2, 3 ]
		},
		'd': {
			'list': [ 1, 2, 3 ]
		}
	};
	succeeds( t, document, patch, expected, 'applies the patch' );
	t.end();
});


// TESTS: SECURITY //

tape( 'apply: a patch cannot reach the prototype of an object', function test( t ) {
	var message;
	var names;
	var paths;
	var patch;
	var i;
	var j;

	message = 'path must not contain `__proto__`, `constructor` or `prototype`';
	names = [ 'add', 'remove', 'replace', 'move', 'copy', 'test' ];
	paths = [
		'/__proto__',
		'/__proto__/polluted',
		'/constructor/prototype/polluted',
		'/tags/__proto__/polluted',
		'/tags/constructor'
	];

	for ( i = 0; i < names.length; i++ ) {
		for ( j = 0; j < paths.length; j++ ) {
			patch = [ operation( names[ i ], paths[ j ], '/title' ) ];
			fails( t, createDocument(), patch, [ 'INVALID_PATCH', 0, paths[ j ], message ], names[ i ] + ' ' + paths[ j ] );
		}
	}
	patch = [ operation( 'copy', '/a', '/constructor/prototype' ) ];
	fails( t, createDocument(), patch, [ 'INVALID_PATCH', 0, '/constructor/prototype', message ], 'copy from a prototype' );

	t.strictEqual( {}.polluted, void 0, 'does not change `Object.prototype`' );
	t.strictEqual( [].polluted, void 0, 'does not change `Array.prototype`' );
	t.end();
});

tape( 'apply: a forbidden key inside a value stays ordinary data', function test( t ) {
	var result;
	var patch;

	patch = JSON.parse( '[{"op":"add","path":"/a","value":{"__proto__":{"polluted":1}}},{"op":"add","path":"/a/b","value":2},{"op":"copy","from":"/a","path":"/c"}]' );
	result = apply( {}, patch );

	t.strictEqual( JSON.stringify( result.document.c ), '{"__proto__":{"polluted":1},"b":2}', 'keeps the key' );
	t.strictEqual( Object.getPrototypeOf( result.document.c ), Object.prototype, 'does not change the prototype of the value' );
	t.strictEqual( {}.polluted, void 0, 'does not change `Object.prototype`' );
	t.end();
});

tape( 'apply: the function treats inherited names as missing, and as ordinary keys when they are added', function test( t ) {
	var expected;
	var names;
	var patch;
	var i;

	names = [ 'toString', 'hasOwnProperty', 'valueOf', '__defineGetter__' ];

	for ( i = 0; i < names.length; i++ ) {
		patch = [ operation( 'remove', '/' + names[ i ] ) ];
		fails( t, {}, patch, [ 'NOT_FOUND', 0, '/' + names[ i ], 'path does not exist' ], names[ i ] + ' is missing' );

		patch = [
			operation( 'add', '/' + names[ i ], 1 ),
			operation( 'test', '/' + names[ i ], 1 ),
			operation( 'add', '/b', 2 )
		];
		expected = {
			'b': 2
		};
		expected[ names[ i ] ] = 1;
		succeeds( t, {}, patch, expected, names[ i ] + ' can be added' );
	}
	t.end();
});


// TESTS: DOCUMENTS //

tape( 'apply: the function accepts a document which is not an array or object', function test( t ) {
	var values;
	var patch;
	var i;

	values = [
		'Chart',
		'',
		0,
		-1.5,
		true,
		false,
		null
	];

	for ( i = 0; i < values.length; i++ ) {
		patch = [
			operation( 'test', '', values[ i ] ),
			operation( 'replace', '', [ 1 ] )
		];
		succeeds( t, values[ i ], patch, [ 1 ], 'replaces ' + JSON.stringify( values[ i ] ) );

		patch = [ operation( 'add', '/0', 1 ) ];
		fails( t, values[ i ], patch, [ 'NOT_FOUND', 0, '/0', 'parent is not an array or object' ], 'cannot add to ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'apply: the function accepts unusual keys', function test( t ) {
	var expected;
	var patch;
	var keys;
	var path;
	var i;

	keys = [
		'',
		' ',
		'/',
		'~',
		'~1',
		'~01',
		'-',
		'0',
		'01',
		'length',
		'null',
		'undefined',
		'a.b[0]',
		'"\\',
		'\u0000',
		'\n',
		'\u00e9',
		'\ud83d\ude00',
		'\ud83d'
	];

	for ( i = 0; i < keys.length; i++ ) {
		path = '/' + keys[ i ].replace( /~/g, '~0' ).replace( /\//g, '~1' );
		patch = [
			operation( 'add', path, [] ),
			operation( 'add', path + '/-', 1 )
		];
		expected = {};
		expected[ keys[ i ] ] = [ 1 ];
		succeeds( t, {}, patch, expected, 'accepts ' + JSON.stringify( keys[ i ] ) );
	}
	t.end();
});

tape( 'apply: the function accepts only exact array positions', function test( t ) {
	var message;
	var tokens;
	var i;

	message = 'array position must be a whole number without leading zeros';
	tokens = [
		'',
		' 0',
		'0 ',
		'00',
		'01',
		'-0',
		'-1',
		'+1',
		'1e0',
		'1.0',
		'0x1',
		'\u0661',
		'length'
	];

	for ( i = 0; i < tokens.length; i++ ) {
		fails( t, [ 'a', 'b' ], [ operation( 'replace', '/' + tokens[ i ], 1 ) ], [ 'NOT_FOUND', 0, '/' + tokens[ i ], message ], 'rejects ' + JSON.stringify( tokens[ i ] ) );
	}

	message = 'array position is out of range';
	tokens = [
		'2',
		'-',
		'4294967295',
		'9007199254740993',
		'9'.repeat( 400 )
	];

	for ( i = 0; i < tokens.length; i++ ) {
		fails( t, [ 'a', 'b' ], [ operation( 'replace', '/' + tokens[ i ], 1 ) ], [ 'NOT_FOUND', 0, '/' + tokens[ i ], message ], 'finds nothing at ' + tokens[ i ].slice( 0, 20 ) );
	}
	t.end();
});

tape( 'apply: the function treats an undefined property as absent', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'a': void 0
	};
	fails( t, document, [ operation( 'remove', '/a' ) ], [ 'NOT_FOUND', 0, '/a', 'path does not exist' ], 'cannot remove it' );

	expected = {
		'a': 1
	};
	result = apply( document, [ operation( 'add', '/a', 1 ) ] );
	t.deepEqual( result.document, expected, 'can add it' );
	t.deepEqual( result.undo, [ operation( 'remove', '/a' ) ], 'removes it to undo the change' );
	t.end();
});

tape( 'apply: the function keeps values which are not JSON if they are not changed', function test( t ) {
	var document;
	var result;

	document = {
		'date': new Date(),
		'a': 1
	};
	result = apply( document, [ operation( 'replace', '/a', 2 ) ] );
	t.strictEqual( result.document.date, document.date, 'keeps the same value' );

	fails( t, document, [ operation( 'add', '/date/x', 1 ) ], [ 'NOT_FOUND', 0, '/date/x', 'parent is not an array or object' ], 'does not look inside it' );
	t.end();
});

tape( 'apply: the function accepts documents and patches from another realm or without a prototype', function test( t ) {
	var document;
	var expected;
	var patch;

	document = vm.runInNewContext( '( { "a": [ 1 ] } )' );
	patch = vm.runInNewContext( '[ { "op": "add", "path": "/a/-", "value": { "b": [ 2 ] } } ]' );
	t.strictEqual( JSON.stringify( apply( document, patch ).document ), '{"a":[1,{"b":[2]}]}', 'accepts another realm' );

	document = Object.create( null );
	document.a = 1;
	expected = {
		'a': 1,
		'b': 2
	};
	t.deepEqual( apply( document, [ operation( 'add', '/b', 2 ) ] ).document, expected, 'accepts an object without a prototype' );
	t.end();
});

tape( 'apply: the function compares numbers by value', function test( t ) {
	t.strictEqual( apply( 0, [ operation( 'test', '', -0 ) ] ).ok, true, '0 equals -0' );
	t.strictEqual( apply( 1, [ operation( 'test', '', 1.0 ) ] ).ok, true, '1 equals 1.0' );
	t.strictEqual( apply( 1e2, [ operation( 'test', '', 100 ) ] ).ok, true, '1e2 equals 100' );
	t.strictEqual( apply( 0.3, [ operation( 'test', '', 0.1 + 0.2 ) ] ).ok, false, '0.3 does not equal 0.1 + 0.2' );
	t.strictEqual( apply( 1, [ operation( 'test', '', true ) ] ).ok, false, '1 does not equal true' );
	t.strictEqual( apply( 0, [ operation( 'test', '', null ) ] ).ok, false, '0 does not equal null' );
	t.end();
});


// TESTS: LARGE INPUT //

tape( 'apply: very deep input does not overflow the call stack', function test( t ) {
	var document;
	var patch;
	var path;

	document = nestArrays( 100000 );
	path = '/0'.repeat( 99999 );

	t.strictEqual( apply( document, [ operation( 'add', path + '/0', 1 ) ] ).ok, true, 'changes the deepest array' );
	t.strictEqual( apply( document, [ operation( 'copy', '/-', '/0' ) ] ).ok, true, 'copies a deep value' );
	t.strictEqual( apply( document, [ operation( 'remove', '/0' ) ] ).ok, true, 'removes a deep value' );

	patch = [ operation( 'test', '', nestArrays( 1000 ) ) ];
	fails( t, document, patch, [ 'TEST_FAILED', 0, '', 'value is not equal to the expected value' ], 'compares with a deep value' );

	// Not frozen, as `deepFreeze` itself would overflow the call stack:
	patch = [
		{
			'op': 'add',
			'path': '/-',
			'value': document
		}
	];
	fails( t, [], patch, [ 'INVALID_PATCH', 0, null, 'value is more than 1,000 levels deep' ], 'rejects a value which is too deep' );
	t.end();
});

tape( 'apply: the function applies a large patch and undoes it', function test( t ) {
	var expected;
	var result;
	var patch;
	var i;

	expected = [];
	patch = [];

	for ( i = 0; i < 2000; i++ ) {
		patch.push( operation( 'add', '/-', i ) );
		expected.push( i );
	}
	result = apply( [], patch );
	t.deepEqual( result.document, expected, 'returns expected document' );
	t.strictEqual( result.undo.length, 2000, 'has one undo operation for each change' );
	t.deepEqual( apply( result.document, result.undo ).document, [], 'restores the document' );
	t.end();
});

tape( 'apply: copying the document into itself many times stays fast', function test( t ) {
	var result;
	var patch;
	var i;

	patch = [];

	for ( i = 0; i < 100; i++ ) {
		patch.push( operation( 'copy', '/' + i, '' ) );
	}
	result = apply( {}, patch );

	// Without sharing, this document would have 2^100 objects:
	t.strictEqual( result.ok, true, 'applies the patch' );
	t.strictEqual( Object.keys( result.document ).length, 100, 'returns expected document' );
	t.end();
});
