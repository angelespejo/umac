import {
	describe,
	expect,
	it,
} from 'vitest'

import {
	formatExtract,
	formatInfo,
	formatMetadata,
	formatOptimize,
	formatOutline,
	formatSearch,
	formatSplit,
} from './format'

const metadata = {
	title            : 'Title',
	author           : 'Author',
	subject          : null,
	keywords         : [ 'one', 'two' ],
	creator          : null,
	producer         : 'Producer',
	creationDate     : null,
	modificationDate : null,
}

describe( 'formatMetadata', () => {

	it( 'formats metadata fields', () => {

		const output = formatMetadata( metadata )
		expect( output ).toContain( 'Title: Title' )
		expect( output ).toContain( 'Author: Author' )
		expect( output ).toContain( 'Subject: (none)' )
		expect( output ).toContain( 'Keywords: one, two' )
		expect( output ).toContain( 'Producer: Producer' )

	} )

} )

describe( 'formatInfo', () => {

	it( 'formats info, permissions, metadata and pages', () => {

		const output = formatInfo( {
			input        : '/tmp/doc.pdf',
			fileSize     : 2048,
			pageCount    : 2,
			encrypted    : true,
			locked       : false,
			majorVersion : 1,
			minorVersion : 7,
			permissions  : {
				printing             : true,
				copying              : false,
				documentChanges      : false,
				documentAssembly     : false,
				contentAccessibility : true,
				commenting           : false,
				formFieldEntry       : false,
			},
			metadata,
			pages : [
				{
					index    : 0,
					width    : 612,
					height   : 792,
					rotation : 0,
					label    : '1',
				},
				{
					index    : 1,
					width    : 612,
					height   : 792,
					rotation : 90,
					label    : 'cover',
				},
			],
		} )

		expect( output ).toContain( 'Pages: 2' )
		expect( output ).toContain( 'PDF version: 1.7' )
		expect( output ).toContain( 'Encrypted: yes' )
		expect( output ).toContain( 'Permissions: printing, contentAccessibility' )
		expect( output ).toContain( 'Restricted: copying, documentChanges' )
		expect( output ).toContain( '[2] 612x792 pt, rotation 90°, label cover' )
		expect( output ).toContain( 'Metadata:' )

	} )

} )

describe( 'formatSearch', () => {

	it( 'formats matches and empty results', () => {

		const output = formatSearch( {
			input   : '/tmp/doc.pdf',
			query   : 'hello',
			count   : 1,
			matches : [
				{
					page   : 2,
					text   : 'Hello',
					bounds : {
						x      : 10,
						y      : 20,
						width  : 30,
						height : 40,
					},
				},
			],
		} )

		expect( output ).toContain( 'Query: hello' )
		expect( output ).toContain( 'Matches: 1' )
		expect( output ).toContain( 'Page 2: Hello [10,20 30x40]' )

		expect( formatSearch( {
			input   : '/tmp/doc.pdf',
			query   : 'missing',
			count   : 0,
			matches : [],
		} ) ).toContain( 'Matches: 0' )

	} )

} )

describe( 'formatOutline', () => {

	it( 'formats nested outline items', () => {

		const output = formatOutline( {
			input : '/tmp/doc.pdf',
			items : [
				{
					title    : 'Chapter 1',
					page     : 1,
					children : [
						{
							title    : 'Section 1.1',
							page     : 2,
							children : [],
						},
					],
				},
				{
					title    : 'Chapter 2',
					page     : null,
					children : [],
				},
			],
		} )

		expect( output ).toContain( 'Outline:' )
		expect( output ).toContain( '  - Chapter 1 (page 1)' )
		expect( output ).toContain( '    - Section 1.1 (page 2)' )
		expect( output ).toContain( '  - Chapter 2' )

		expect( formatOutline( {
			input : '/tmp/doc.pdf',
			items : [],
		} ) ).toBe( 'Outline: (empty)' )

	} )

} )

describe( 'formatSplit / formatExtract / formatOptimize', () => {

	it( 'formats split output', () => {

		const output = formatSplit( {
			input     : '/tmp/doc.pdf',
			pageCount : 3,
			files     : [
				{
					output : '/tmp/doc-page-1.pdf',
					pages  : [ 1 ],
				},
			],
		} )

		expect( output ).toContain( 'Split into 1 file(s):' )
		expect( output ).toContain( '/tmp/doc-page-1.pdf (pages 1)' )

	} )

	it( 'formats extract output', () => {

		const output = formatExtract( {
			input  : '/tmp/doc.pdf',
			format : 'png',
			files  : [
				{
					page   : 1,
					output : '/tmp/doc-page-1.png',
					width  : 850,
					height : 1100,
				},
			],
		} )

		expect( output ).toContain( 'Extracted 1 image(s) (png):' )
		expect( output ).toContain( '/tmp/doc-page-1.png (page 1, 850x1100)' )

	} )

	it( 'formats optimize output', () => {

		const output = formatOptimize( {
			input        : '/tmp/doc.pdf',
			output       : '/tmp/doc-optimized.pdf',
			sizeBefore   : 2048,
			sizeAfter    : 1024,
			savedBytes   : 1024,
			savedPercent : 50,
			options      : {
				screen          : true,
				jpeg            : true,
				burnAnnotations : false,
			},
		} )

		expect( output ).toContain( 'Output: /tmp/doc-optimized.pdf' )
		expect( output ).toContain( 'Size before: 2 KiB' )
		expect( output ).toContain( 'Size after: 1 KiB' )
		expect( output ).toContain( 'Saved: 1 KiB (50%)' )
		expect( output ).toContain( 'screen=on, jpeg=on, burn-annotations=off' )

	} )

} )
