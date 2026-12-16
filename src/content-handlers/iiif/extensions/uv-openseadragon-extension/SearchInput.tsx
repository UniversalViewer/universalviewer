import React, { useEffect, useRef, useState } from "react";
import { IIIFEvents } from "../../IIIFEvents";
import { IIIFExtensionHost } from "../../IIIFExtensionHost";
import { AutoComplete } from "../../modules/uv-shared-module/AutoComplete";
import { Strings } from "../../Utils";
import { OpenSeadragonExtensionEvents } from "./Events";
import OpenSeadragonExtension from "./Extension";
// import { Search } from "./Icons";
const $ = require("jquery");

interface Props {
  extensionHost: IIIFExtensionHost;
  extension: OpenSeadragonExtension;
  content: {
    searchWithin: string;
    enterKeyword: string;
  };
  autocompleteAllowWords: boolean;
}

const SearchInput: React.FC<Props> = ({
  extensionHost,
  extension,
  content,
  autocompleteAllowWords,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [searching, setSearching] = useState(false);

  const autocompleteUri = extension.getAutoCompleteUri();

  const search = (terms: string) => {
    const input = inputRef.current;
    if (!input) return;

    if (!terms.trim()) {
      extension.showMessage(
        extension.data.config!.modules.genericDialogue.content.emptyValue,
        () => input.focus()
      );
      return;
    }

    input.blur();
    setSearching(true);
    extensionHost.publish(OpenSeadragonExtensionEvents.SEARCH, terms.trim());
  };

  useEffect(() => {
    const input = inputRef.current!;

    extensionHost.subscribe(IIIFEvents.ANNOTATIONS, () => setSearching(false));
    extensionHost.subscribe(IIIFEvents.ANNOTATIONS_EMPTY, () =>
      setSearching(false)
    );
    extensionHost.subscribe(IIIFEvents.CLEAR_ANNOTATIONS, () => {
      input.value = "";
      input.focus();
    });

    // use the current AutoComplete component for now
    if (autocompleteUri) {
      new AutoComplete(
        $(input),
        (terms: string, cb: (results: string[]) => void) => {
          fetch(Strings.format(autocompleteUri, terms))
            .then((response) => response.json())
            .then((results) => cb(results));
        },
        (results: any) => $.map(results.terms, (result: any) => result.match),
        search,
        300,
        2,
        false,
        autocompleteAllowWords
      );
    }
  }, []);

  return (
    <div className="search">
      <div className="searchOptions">
        <label className="label" htmlFor="searchWithinInput">
          {content.searchWithin}
        </label>
        {/* AutoComplete adds its results list in here, so React must never add
            or remove children of this element, only update attributes */}
        <div className="searchTextContainer">
          <input
            ref={inputRef}
            id="searchWithinInput"
            className={searching ? "searchText searching" : "searchText"}
            type="text"
            autoComplete="off"
            maxLength={100}
            placeholder={content.enterKeyword}
            onKeyDown={(e) => {
              if (!autocompleteUri && e.key === "Enter") {
                search(e.currentTarget.value);
              }
            }}
          />
          <button
            type="button"
            className="imageButton searchButton"
            aria-label={content.searchWithin}
            title={content.searchWithin}
            onClick={() => search(inputRef.current?.value ?? "")}
          />
        </div>
      </div>
    </div>
  );
};

export default SearchInput;
